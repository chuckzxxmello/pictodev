namespace PictoIMS.API.Models;

public static class AccessRoles
{
    public const string Admin = "Admin";
    public const string Manager = "Manager";
    public const string User = "User";
    public const string Staff = Admin + "," + Manager;

    public static bool IsKnown(string role) => role is Admin or Manager or User;
}
