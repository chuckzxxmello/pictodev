using System.ComponentModel.DataAnnotations.Schema;

namespace PictoIMS.API.Models;

[Table("audit_activity", Schema = "public")]
public sealed class AuditActivity
{
    [Column("id")]
    public long Id { get; set; }

    [Column("occurred_at", TypeName = "timestamp with time zone")]
    public DateTime OccurredAt { get; set; } = DateTime.UtcNow;

    [Column("action")]
    public string Action { get; set; } = string.Empty;

    [Column("actor_user_id")]
    public int ActorUserId { get; set; }

    [Column("actor_username")]
    public string ActorUsername { get; set; } = string.Empty;

    [Column("actor_role")]
    public string ActorRole { get; set; } = string.Empty;

    [Column("target")]
    public string? Target { get; set; }

    [Column("previous_role")]
    public string? PreviousRole { get; set; }

    [Column("new_role")]
    public string? NewRole { get; set; }
}
