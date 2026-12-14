using System.Security.Claims;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using PictoIMS.API.Data;
using PictoIMS.API.DTOs;
using PictoIMS.API.Models;

namespace PictoIMS.API.Services;

public sealed class AuditTrail(ApplicationDbContext db, IHttpContextAccessor accessor)
{
    public UserDto Actor => accessor.HttpContext?.Items[typeof(UserDto)] as UserDto
        ?? throw new InvalidOperationException("A verified account is required.");

    public Guid ActorSessionVersion => Guid.Parse(
        accessor.HttpContext!.User.FindFirstValue(AccountSessions.VersionClaim)!);

    public void Add(string action, string? target = null, string? previousRole = null, string? newRole = null,
        UserDto? actor = null)
    {
        actor ??= Actor;
        db.AuditActivities.Add(new AuditActivity
        {
            Action = action,
            ActorUserId = actor.UserId,
            ActorUsername = actor.Username,
            ActorRole = actor.Role,
            Target = target,
            PreviousRole = previousRole,
            NewRole = newRole
        });
    }

    public void AddUpdate(string action, string target, object entity)
    {
        db.ChangeTracker.DetectChanges();
        var fields = db.Entry(entity).Properties.Where(property => property.IsModified)
            .Select(property => property.Metadata.Name).ToArray();
        if (fields.Length > 0)
            Add(action, $"{target} · {string.Join(", ", fields)}");
    }

    public async Task SignInAsync(UserDto account, CancellationToken cancellationToken)
    {
        Add("Signed in", actor: account);
        await db.SaveChangesAsync(cancellationToken);
    }

    public static async Task RecordDeniedAsync(ForbiddenContext context)
    {
        var http = context.HttpContext;
        if (http.User.FindFirstValue(ClaimTypes.NameIdentifier) is null ||
            http.Items[typeof(UserDto)] is not UserDto)
            return;

        var services = http.RequestServices;
        try
        {
            var endpoint = (http.GetEndpoint() as RouteEndpoint)?.RoutePattern.RawText;
            services.GetRequiredService<AuditTrail>().Add("Access denied", $"{http.Request.Method} {endpoint}");
            await services.GetRequiredService<ApplicationDbContext>().SaveChangesAsync(http.RequestAborted);
        }
        catch (Exception error)
        {
            services.GetRequiredService<ILogger<AuditTrail>>().LogWarning(error, "Could not record denied access");
        }
    }
}
