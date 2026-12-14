using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using PictoIMS.API.Data;
using PictoIMS.API.DTOs;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using PictoIMS.API.Models;

namespace PictoIMS.API.Services
{
    public class AuthService : IAuthService
    {
        private readonly ApplicationDbContext _context;
        private readonly AccountSessions _sessions;

        public AuthService(ApplicationDbContext context, AccountSessions sessions)
        {
            _context = context;
            _sessions = sessions;
        }

        public async Task<AuthResultDto> AuthenticateAsync(string username, string password)
        {
            var user = await _context.Users.FirstOrDefaultAsync(u => u.Username == username);
            if (user == null || !AccessRoles.IsKnown(user.Role))
            {
                return new AuthResultDto { Success = false, Message = "Invalid username or password." };
            }

            if (!BCrypt.Net.BCrypt.Verify(password, user.PasswordHash))
            {
                return new AuthResultDto { Success = false, Message = "Invalid username or password." };
            }

            var token = GenerateJwtToken(user);

            return new AuthResultDto
            {
                Success = true,
                Token = token,
                User = new UserDto
                {
                    UserId = user.UserId,
                    Username = user.Username,
                    FullName = user.FullName,
                    Role = user.Role
                }
            };
        }

        private string GenerateJwtToken(Models.User user)
        {
            var claims = new[]
            {
                new Claim(ClaimTypes.NameIdentifier, user.UserId.ToString()),
                new Claim(ClaimTypes.Name, user.Username),
                new Claim(ClaimTypes.Role, user.Role),
                new Claim(AccountSessions.VersionClaim, user.SessionVersion.ToString())
            };

            var creds = new SigningCredentials(_sessions.Key, SecurityAlgorithms.HmacSha256);

            var token = new JwtSecurityToken(
                issuer: _sessions.Issuer,
                audience: _sessions.Audience,
                claims: claims,
                expires: DateTime.UtcNow.AddHours(2),
                signingCredentials: creds
            );

            return new JwtSecurityTokenHandler().WriteToken(token);
        }
    }
}
