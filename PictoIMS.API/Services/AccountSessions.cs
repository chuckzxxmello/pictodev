using System.Security.Claims;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using PictoIMS.API.Data;
using PictoIMS.API.DTOs;
using PictoIMS.API.Models;

namespace PictoIMS.API.Services;

public sealed record AccountSessions(SymmetricSecurityKey Key, string? Issuer, string? Audience)
{
    public const string VersionClaim = "picto_session_version";

    public static async Task ValidateAsync(TokenValidatedContext context)
    {
        var principal = context.Principal;
        if (!int.TryParse(principal?.FindFirstValue(ClaimTypes.NameIdentifier), out var id) ||
            !Guid.TryParse(principal.FindFirstValue(VersionClaim), out var version))
        {
            context.Fail("The session is invalid.");
            return;
        }

        var db = context.HttpContext.RequestServices.GetRequiredService<ApplicationDbContext>();
        var user = await db.Users.AsNoTracking().SingleOrDefaultAsync(u => u.UserId == id,
            context.HttpContext.RequestAborted);
        if (user is null || !AccessRoles.IsKnown(user.Role) || user.SessionVersion != version ||
            user.Role != principal.FindFirstValue(ClaimTypes.Role) || user.Username != principal.Identity?.Name)
        {
            context.Fail("The account changed. Sign in again.");
            return;
        }

        context.HttpContext.Items[typeof(UserDto)] = new UserDto
        {
            UserId = user.UserId,
            Username = user.Username,
            FullName = user.FullName,
            Role = user.Role
        };
    }
}
