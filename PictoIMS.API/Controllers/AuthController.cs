using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using PictoIMS.API.DTOs;
using PictoIMS.API.Services;

namespace PictoIMS.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
public sealed class AuthController(IAuthService auth, AuditTrail audit) : ControllerBase
{
    [AllowAnonymous]
    [EnableRateLimiting("SignIn")]
    [HttpPost("login")]
    public async Task<IActionResult> Login([FromBody] LoginDto loginDto, CancellationToken cancellationToken)
    {
        var result = await auth.AuthenticateAsync(loginDto.Username, loginDto.Password);
        if (!result.Success || result.User is null)
            return Unauthorized(result.Message);

        await audit.SignInAsync(result.User, cancellationToken);
        return Ok(new { token = result.Token, user = result.User });
    }

    [HttpGet("me")]
    public IActionResult Me() => HttpContext.Items[typeof(UserDto)] is UserDto account
        ? Ok(account)
        : Unauthorized();
}
