using System.Security.Cryptography;
using EditorsChoicePlugin.Api;
using EditorsChoicePlugin.Configuration;
using EditorsChoicePlugin.Services;
using MediaBrowser.Common.Configuration;
using MediaBrowser.Controller.Configuration;
using MediaBrowser.Controller.Library;
using MediaBrowser.Controller.TV;
using MediaBrowser.Model.Serialization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Logging.Abstractions;
using Moq;
using Xunit;

namespace EditorsChoicePlugin.Tests;

[Collection("Plugin instance")]
public class VendorAssetTests
{
    // SHA-256 of the files in the @splidejs/splide 4.1.4 npm package (identical on jsDelivr).
    // A change here means the bundled carousel is no longer the published release.
    private const string SplideScriptSha256 = "159b16ec7d95e57f531a29d28e3c18278d7d5e46b6ec8f173c3996af21a55adc";
    private const string SplideStylesheetSha256 = "e6e2a25c4c1b69087d720776ff9569e9698c9ec52bdd5659c346bcaca9ce28d5";

    [Fact]
    public void ServesTheBundledSplideScript()
    {
        var result = Assert.IsType<FileStreamResult>(CreateController().GetSplideScript());

        Assert.Equal("application/javascript", result.ContentType);
        Assert.NotNull(result.EntityTag);
        Assert.Equal(SplideScriptSha256, Sha256(result.FileStream));
    }

    [Fact]
    public void ServesTheBundledSplideStylesheet()
    {
        var controller = CreateController();
        var result = Assert.IsType<FileStreamResult>(controller.GetSplideStylesheet());

        Assert.Equal("text/css", result.ContentType);
        Assert.Equal("no-cache", controller.Response.Headers.CacheControl.ToString());
        Assert.Equal(SplideStylesheetSha256, Sha256(result.FileStream));
    }

    [Fact]
    public void ShipsTheSplideLicence()
    {
        using var stream = typeof(Plugin).Assembly.GetManifestResourceStream("EditorsChoicePlugin.Vendor.Splide.LICENSE");
        Assert.NotNull(stream);
        using var reader = new StreamReader(stream);
        var licence = reader.ReadToEnd();

        Assert.Contains("The MIT License", licence);
        Assert.Contains("Naotoshi Fujita", licence);
    }

    [Fact]
    public void ServesTheClientScriptWithItsSettingsInsideOneFunction()
    {
        var result = Assert.IsType<ContentResult>(CreateController().GetClientScript());

        Assert.Equal("application/javascript", result.ContentType);
        // tests/browser/client-script.cjs builds the script the same way.
        Assert.StartsWith("(() => {\nconst editorsChoiceBootstrap = {", result.Content);
        Assert.EndsWith("})();\n})();\n", result.Content);
    }

    private static string Sha256(Stream stream)
    {
        using (stream) return Convert.ToHexStringLower(SHA256.HashData(stream));
    }

    private static EditorsChoiceActivityController CreateController()
    {
        var paths = new Mock<IApplicationPaths>();
        paths.SetupGet(p => p.PluginsPath).Returns(Path.GetTempPath());
        paths.SetupGet(p => p.PluginConfigurationsPath).Returns(Path.GetTempPath());
        var serializer = new Mock<IXmlSerializer>();
        serializer.Setup(s => s.DeserializeFromFile(typeof(PluginConfiguration), It.IsAny<string>()))
            .Returns(new PluginConfiguration());
        _ = new Plugin(paths.Object, serializer.Object, NullLogger<Plugin>.Instance,
            Mock.Of<IServiceProvider>(), Mock.Of<IServerConfigurationManager>());

        var users = Mock.Of<IUserManager>();
        var library = Mock.Of<ILibraryManager>();
        return new EditorsChoiceActivityController(users, Mock.Of<IUserDataManager>(), library,
            Mock.Of<ITVSeriesManager>(), NullLogger<EditorsChoiceActivityController>.Instance,
            new HeroSelectionCache(users, library, new RotatingSelectionStore(), NullLogger<HeroSelectionCache>.Instance))
        {
            ControllerContext = new ControllerContext { HttpContext = new DefaultHttpContext() },
        };
    }
}
