using Microsoft.EntityFrameworkCore.Storage;
﻿using Microsoft.EntityFrameworkCore;
using PictoIMS.API.Data;
using PictoIMS.API.Models;
using BCrypt.Net;

namespace PictoIMS.API.Services
{
    public class UserService : IUserService
    {
        private readonly ApplicationDbContext _context;
        private readonly ILogger<UserService> _logger;
        private readonly AuditTrail _audit;

        public UserService(ApplicationDbContext context, ILogger<UserService> logger, AuditTrail audit)
        {
            _context = context;
            _logger = logger;
            _audit = audit;
        }

        public async Task<IEnumerable<User>> GetAllUsersAsync()
        {
            try
            {
                return await _context.Users
                    .OrderBy(u => u.Username)
                    .ToListAsync();
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error retrieving all users");
                throw;
            }
        }

        public async Task<User?> GetUserByIdAsync(int id)
        {
            try
            {
                return await _context.Users.FindAsync(id);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error retrieving user with ID: {UserId}", id);
                throw;
            }
        }

        public async Task<User?> GetUserByUsernameAsync(string username)
        {
            try
            {
                return await _context.Users
                    .FirstOrDefaultAsync(u => u.Username.ToLower() == username.ToLower());
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error retrieving user with username: {Username}", username);
                throw;
            }
        }

        public async Task<User> CreateUserAsync(CreateUserDto createUserDto)
        {
            try
            {
                // Validate required fields
                if (string.IsNullOrWhiteSpace(createUserDto.Username))
                    throw new ArgumentException("Username is required");

                if (string.IsNullOrWhiteSpace(createUserDto.Password))
                    throw new ArgumentException("Password is required");

                if (string.IsNullOrWhiteSpace(createUserDto.FullName))
                    throw new ArgumentException("Full name is required");

                if (string.IsNullOrWhiteSpace(createUserDto.Role))
                    throw new ArgumentException("Role is required");

                await using var transaction = await BeginAccountChangeAsync();

                // Check if username already exists
                if (await UsernameExistsAsync(createUserDto.Username))
                    throw new InvalidOperationException($"Username '{createUserDto.Username}' already exists");

                // Check if email already exists (if provided)
                if (!string.IsNullOrWhiteSpace(createUserDto.Email) && await EmailExistsAsync(createUserDto.Email))
                    throw new InvalidOperationException($"Email '{createUserDto.Email}' already exists");

                // Validate role
                if (!AccessRoles.IsKnown(createUserDto.Role))
                    throw new ArgumentException("Role must be Admin, Manager or User.");

                // Hash the password
                string passwordHash = BCrypt.Net.BCrypt.HashPassword(createUserDto.Password, 12);

                // Create user entity
                var user = new User
                {
                    Username = createUserDto.Username.Trim(),
                    PasswordHash = passwordHash,
                    FullName = createUserDto.FullName.Trim(),
                    Role = createUserDto.Role,
                    Email = string.IsNullOrWhiteSpace(createUserDto.Email) ? null : createUserDto.Email.Trim().ToLower(),
                    Phone = string.IsNullOrWhiteSpace(createUserDto.Phone) ? null : createUserDto.Phone.Trim(),
                    DateCreated = DateTime.UtcNow
                };

                _context.Users.Add(user);
                _audit.Add("Account created", user.Username, newRole: user.Role);
                await _context.SaveChangesAsync();

                await transaction.CommitAsync();
                _logger.LogInformation("User created successfully: {Username}", user.Username);
                return user;
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error creating user: {Username}", createUserDto.Username);
                throw;
            }
        }

        public async Task<User?> UpdateUserAsync(int id, UpdateUserDto updateUserDto)
        {
            try
            {
                await using var transaction = await BeginAccountChangeAsync();
                var existingUser = await GetUserByIdAsync(id);
                if (existingUser == null)
                    return null;

                // Check username uniqueness (if changing)
                if (!string.IsNullOrWhiteSpace(updateUserDto.Username) &&
                    updateUserDto.Username != existingUser.Username &&
                    await UsernameExistsAsync(updateUserDto.Username, id))
                {
                    throw new InvalidOperationException($"Username '{updateUserDto.Username}' already exists");
                }

                // Check email uniqueness (if changing)
                if (!string.IsNullOrWhiteSpace(updateUserDto.Email) &&
                    updateUserDto.Email.ToLower() != existingUser.Email?.ToLower() &&
                    await EmailExistsAsync(updateUserDto.Email, id))
                {
                    throw new InvalidOperationException($"Email '{updateUserDto.Email}' already exists");
                }

                // Validate role (if changing)
                if (!string.IsNullOrWhiteSpace(updateUserDto.Role))
                {
                    if (!AccessRoles.IsKnown(updateUserDto.Role))
                    throw new ArgumentException("Role must be Admin, Manager or User.");
                }

                var previousRole = existingUser.Role;
                var previousUsername = existingUser.Username;
                var passwordChanged = !string.IsNullOrWhiteSpace(updateUserDto.Password);
                if (updateUserDto.Role is AccessRoles.User or AccessRoles.Manager)
                    await EnsureAdminRemainsAsync([existingUser]);

                // Update fields if provided
                if (!string.IsNullOrWhiteSpace(updateUserDto.Username))
                    existingUser.Username = updateUserDto.Username.Trim();

                if (!string.IsNullOrWhiteSpace(updateUserDto.Password))
                    existingUser.PasswordHash = BCrypt.Net.BCrypt.HashPassword(updateUserDto.Password, 12);

                if (!string.IsNullOrWhiteSpace(updateUserDto.FullName))
                    existingUser.FullName = updateUserDto.FullName.Trim();

                if (!string.IsNullOrWhiteSpace(updateUserDto.Role))
                    existingUser.Role = updateUserDto.Role;

                if (updateUserDto.Email != null)
                    existingUser.Email = string.IsNullOrWhiteSpace(updateUserDto.Email) ? null : updateUserDto.Email.Trim().ToLower();

                if (updateUserDto.Phone != null)
                    existingUser.Phone = string.IsNullOrWhiteSpace(updateUserDto.Phone) ? null : updateUserDto.Phone.Trim();

                var roleChanged = previousRole != existingUser.Role;
                if (roleChanged || passwordChanged || previousUsername != existingUser.Username)
                    existingUser.SessionVersion = Guid.NewGuid();

                _audit.Add(roleChanged ? "Role changed" : "Account updated", existingUser.Username,
                    previousRole: roleChanged ? previousRole : null,
                    newRole: roleChanged ? existingUser.Role : null);
                if (passwordChanged)
                    _audit.Add("Password reset", existingUser.Username);
                await _context.SaveChangesAsync();
                await transaction.CommitAsync();

                _logger.LogInformation("User updated successfully: {Username}", existingUser.Username);
                return existingUser;
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error updating user with ID: {UserId}", id);
                throw;
            }
        }

        public async Task<bool> DeleteUserAsync(int id)
        {
            try
            {
                await using var transaction = await BeginAccountChangeAsync();
                var user = await GetUserByIdAsync(id);
                if (user == null)
                    return false;

                await EnsureAdminRemainsAsync([user]);
                _audit.Add("Account deleted", user.Username, previousRole: user.Role);
                _context.Users.Remove(user);
                await _context.SaveChangesAsync();
                await transaction.CommitAsync();

                _logger.LogInformation("User deleted successfully: {Username}", user.Username);
                return true;
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error deleting user with ID: {UserId}", id);
                throw;
            }
        }

        public async Task<bool> DeleteUsersBulkAsync(int[] userIds)
        {
            try
            {
                if (userIds == null || !userIds.Any())
                    return false;

                await using var transaction = await BeginAccountChangeAsync();
                var users = await _context.Users
                    .Where(u => userIds.Contains(u.UserId))
                    .ToListAsync();

                if (!users.Any())
                    return false;

                await EnsureAdminRemainsAsync(users);
                foreach (var user in users)
                    _audit.Add("Account deleted", user.Username, previousRole: user.Role);
                _context.Users.RemoveRange(users);
                await _context.SaveChangesAsync();
                await transaction.CommitAsync();

                _logger.LogInformation("Bulk deleted {Count} users", users.Count);
                return true;
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error bulk deleting users");
                throw;
            }
        }

        private async Task<IDbContextTransaction> BeginAccountChangeAsync()
        {
            var transaction = await _context.Database.BeginTransactionAsync();
            try
            {
                await _context.Database.ExecuteSqlRawAsync("LOCK TABLE public.users IN SHARE ROW EXCLUSIVE MODE");
                var actorId = _audit.Actor.UserId;
                var sessionVersion = _audit.ActorSessionVersion;
                if (!await _context.Users.AnyAsync(user => user.UserId == actorId &&
                    user.Role == AccessRoles.Admin && user.SessionVersion == sessionVersion))
                    throw new InvalidOperationException("The administrator session changed. Sign in again.");

                return transaction;
            }
            catch
            {
                await transaction.DisposeAsync();
                throw;
            }
        }

        private async Task EnsureAdminRemainsAsync(IEnumerable<User> affected)
        {
            var adminIds = affected.Where(user => user.Role == AccessRoles.Admin)
                .Select(user => user.UserId).ToArray();
            if (adminIds.Length != 0 && !await _context.Users.AnyAsync(user =>
                    user.Role == AccessRoles.Admin && !adminIds.Contains(user.UserId)))
                throw new InvalidOperationException("At least one administrator must remain.");
        }

        public async Task<bool> UserExistsAsync(int id)
        {
            try
            {
                return await _context.Users.AnyAsync(u => u.UserId == id);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error checking if user exists with ID: {UserId}", id);
                throw;
            }
        }

        public async Task<bool> UsernameExistsAsync(string username, int? excludeUserId = null)
        {
            try
            {
                var query = _context.Users.Where(u => u.Username.ToLower() == username.ToLower());

                if (excludeUserId.HasValue)
                    query = query.Where(u => u.UserId != excludeUserId.Value);

                return await query.AnyAsync();
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error checking username existence: {Username}", username);
                throw;
            }
        }

        public async Task<bool> EmailExistsAsync(string email, int? excludeUserId = null)
        {
            try
            {
                if (string.IsNullOrWhiteSpace(email))
                    return false;

                var query = _context.Users.Where(u => u.Email != null && u.Email.ToLower() == email.ToLower());

                if (excludeUserId.HasValue)
                    query = query.Where(u => u.UserId != excludeUserId.Value);

                return await query.AnyAsync();
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error checking email existence: {Email}", email);
                throw;
            }
        }
    }
}