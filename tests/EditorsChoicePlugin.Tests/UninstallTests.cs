using EditorsChoicePlugin.Helpers;
using MediaBrowser.Common.Configuration;
using MediaBrowser.Controller.Configuration;
using MediaBrowser.Model.Serialization;
using Microsoft.Extensions.Logging.Abstractions;
using Moq;
using Xunit;

namespace EditorsChoicePlugin.Tests;

[Collection("Plugin instance")]
public sealed class UninstallTests : IDisposable
{
    private const string Page =
        "<!DOCTYPE html><html><head><title>Jellyfin – 中文</title></head><body>\r\n" +
        "<script plugin=\"OtherPlugin\" src=\"/Other/script\"></script><script defer src=\"main.js\"></script></body></html>\n";

    private readonly string _webPath = Directory.CreateTempSubdirectory("editors-choice-").FullName;
    private readonly Mock<IApplicationPaths> _paths = new();

    public UninstallTests()
    {
        _paths.SetupGet(p => p.PluginsPath).Returns(_webPath);
        _paths.SetupGet(p => p.PluginConfigurationsPath).Returns(_webPath);
        _paths.SetupGet(p => p.WebPath).Returns(_webPath);
    }

    private string IndexFile => Path.Combine(_webPath, "index.html");

    public void Dispose() => Directory.Delete(_webPath, true);

    [Theory]
    [InlineData("")]
    [InlineData("/jellyfin")]
    public void RemovesOnlyTheInjectedTag(string basePath)
    {
        File.WriteAllText(IndexFile, Page);
        Assert.True(DirectScriptInjector.TryInject(_paths.Object, basePath, NullLogger.Instance));
        Assert.Contains(basePath + "/EditorsChoice/script", File.ReadAllText(IndexFile));

        CreatePlugin().OnUninstalling();

        Assert.Equal(Page, File.ReadAllText(IndexFile));
    }

    [Fact]
    public void LeavesAnIndexWithoutTheTagUntouched()
    {
        File.WriteAllText(IndexFile, Page);
        var written = new DateTime(2020, 1, 1, 0, 0, 0, DateTimeKind.Utc);
        File.SetLastWriteTimeUtc(IndexFile, written);

        CreatePlugin().OnUninstalling();

        Assert.Equal(written, File.GetLastWriteTimeUtc(IndexFile));
    }

    [Fact]
    public void UninstallsWhenTheIndexIsMissingOrCannotBeOpened()
    {
        CreatePlugin().OnUninstalling();

        File.WriteAllText(IndexFile, Page);
        DirectScriptInjector.TryInject(_paths.Object, string.Empty, NullLogger.Instance);
        using var locked = new FileStream(IndexFile, FileMode.Open, FileAccess.ReadWrite, FileShare.None);
        CreatePlugin().OnUninstalling();
    }

    private Plugin CreatePlugin() => new(_paths.Object, Mock.Of<IXmlSerializer>(), NullLogger<Plugin>.Instance,
        Mock.Of<IServiceProvider>(), Mock.Of<IServerConfigurationManager>());
}
