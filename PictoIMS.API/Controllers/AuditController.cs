using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using PictoIMS.API.Data;
using PictoIMS.API.Models;

namespace PictoIMS.API.Controllers;

[ApiController]
[Route("api/audit")]
[Authorize(Roles = AccessRoles.Admin)]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
public sealed class AuditController(ApplicationDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> Get([FromQuery] long? beforeId, [FromQuery] string? search,
        [FromQuery] int page = 1, [FromQuery] int? pageSize = null, CancellationToken cancellationToken = default)
    {
        var query = db.AuditActivities.AsNoTracking();
        if (beforeId.HasValue)
            query = query.Where(entry => entry.Id < beforeId.Value);

        var term = search?.Trim().ToLowerInvariant();
        if (!string.IsNullOrEmpty(term))
        {
            if (term.Length > 120) return BadRequest("Search must be 120 characters or fewer.");
            query = query.Where(entry => entry.ActorUsername.ToLower().Contains(term) ||
                entry.ActorRole.ToLower().Contains(term) || entry.Action.ToLower().Contains(term) ||
                (entry.Target != null && entry.Target.ToLower().Contains(term)) ||
                (entry.PreviousRole != null && entry.PreviousRole.ToLower().Contains(term)) ||
                (entry.NewRole != null && entry.NewRole.ToLower().Contains(term)));
        }

        var size = pageSize is 10 or 25 or 100 ? pageSize.Value : 50;
        var total = await query.CountAsync(cancellationToken);
        var lastPage = total == 0 ? 1 : ((total - 1) / size) + 1;
        page = Math.Clamp(page, 1, lastPage);
        var entries = await query.OrderByDescending(entry => entry.Id)
            .Skip((page - 1) * size).Take(size + 1).ToListAsync(cancellationToken);
        var items = entries.Take(size).ToArray();
        var nextBeforeId = entries.Count > size ? items[^1].Id : (long?)null;
        return Ok(new { items, total, page, nextBeforeId });
    }
}
