using System.Text.Json;
using System.Text.RegularExpressions;
using AngleSharp.Dom;
using AngleSharp.Html.Parser;
using MediaBrowser.Common.Configuration;
using MediaBrowser.Controller.Configuration;
using MediaBrowser.Model.Serialization;
using Microsoft.Extensions.Logging.Abstractions;
using Moq;
using Xunit;

namespace EditorsChoicePlugin.Tests;

/// <summary>
/// The settings page is written in English and translated by looking up its English
/// text (see t() and localizeTree() in web/settings). These tests keep every language
/// table in step with the page: a changed English string must be retranslated.
/// </summary>
[Collection("Plugin instance")]
public partial class SettingsTranslationTests
{
    // Names, code and examples that read the same in every language.
    private static readonly HashSet<string> Untranslated =
    [
        "Editor's Choice",
        "X1",
        "Y1",
        "X2",
        "Y2",
        "https://example.com/banner.jpg",
        "https://example.com/help",
        "#/home.html",
        ".editorsChoiceItemOverview { letter-spacing: .01em; }",
    ];

    private static readonly string[] LocalizedAttributes = ["placeholder", "aria-label", "title"];

    private static readonly string[] SkippedElements = ["STYLE", "SCRIPT", "CODE", "TEXTAREA"];

    public static TheoryData<string> Languages => new(Plugin.SettingsLanguages);

    [Theory]
    [MemberData(nameof(Languages))]
    public void TableTranslatesEveryStringOnThePage(string language)
    {
        var expected = PageStrings();
        var table = ReadTable(language);

        Assert.Empty(expected.Except(table.Keys).Order());
        Assert.Empty(table.Keys.Except(expected).Order());
    }

    [Theory]
    [MemberData(nameof(Languages))]
    public void TranslationsKeepPlaceholders(string language)
    {
        var mismatched = ReadTable(language)
            .Where(entry => string.IsNullOrWhiteSpace(entry.Value)
                || Placeholder().Count(entry.Key) != Placeholder().Count(entry.Value))
            .Select(entry => entry.Key)
            .ToList();

        Assert.Empty(mismatched);
    }

    [Fact]
    public void PageAndPluginOfferTheSameLanguages()
    {
        var declared = TranslatedLanguages().Match(SettingsScript());
        Assert.True(declared.Success, "translatedLanguages was not found in web/settings.");
        var pageLanguages = QuotedString().Matches(declared.Groups[1].Value).Select(match => match.Groups[1].Value);

        Assert.Equal(Plugin.SettingsLanguages.Order(), pageLanguages.Order());
        var files = Directory.GetFiles(SourcePath("Configuration", "Strings"), "*.json").Select(Path.GetFileNameWithoutExtension);
        Assert.Equal(Plugin.SettingsLanguages.Order(), files.Order());
    }

    [Fact]
    public void EveryTableIsServedAsAPluginPage()
    {
        var paths = new Mock<IApplicationPaths>();
        paths.SetupGet(p => p.PluginsPath).Returns(Path.GetTempPath());
        paths.SetupGet(p => p.PluginConfigurationsPath).Returns(Path.GetTempPath());
        var plugin = new Plugin(
            paths.Object,
            Mock.Of<IXmlSerializer>(),
            NullLogger<Plugin>.Instance,
            Mock.Of<IServiceProvider>(),
            Mock.Of<IServerConfigurationManager>());
        var pages = plugin.GetPages().ToList();
        var resources = typeof(Plugin).Assembly.GetManifestResourceNames();

        // Jellyfin's plugin list opens the first page that appears in the menu.
        Assert.True(pages[0].EnableInMainMenu);
        foreach (var language in Plugin.SettingsLanguages)
        {
            var page = Assert.Single(pages, page => page.Name == $"EditorsChoice.Strings.{language}.json");
            Assert.False(page.EnableInMainMenu);
            Assert.Contains(page.EmbeddedResourcePath, resources);
        }
    }

    /// <summary>
    /// Mirrors what the settings script translates: the page's text and readable attributes
    /// (whitespace collapsed, as localizeTree matches them) and every literal passed
    /// to t() or translatable() (matched exactly).
    /// </summary>
    private static HashSet<string> PageStrings()
    {
        var strings = new HashSet<string>(StringComparer.Ordinal);
        void AddMarkup(string? text)
        {
            var key = Whitespace().Replace(text ?? string.Empty, " ").Trim();
            if (key.Length > 0 && !Untranslated.Contains(key)) strings.Add(key);
        }

        var document = new HtmlParser().ParseDocument(File.ReadAllText(SourcePath("Configuration", "configPage.html")));
        var page = document.QuerySelector("[data-role='page']");
        Assert.NotNull(page);
        foreach (var node in page.GetDescendants())
        {
            if (node is IText text && !text.GetAncestors().OfType<IElement>().Any(element => SkippedElements.Contains(element.TagName.ToUpperInvariant())))
            {
                AddMarkup(text.Data);
            }
            else if (node is IElement element)
            {
                foreach (var attribute in LocalizedAttributes) AddMarkup(element.GetAttribute(attribute));
            }
        }

        foreach (System.Text.RegularExpressions.Match match in TranslatedLiteral().Matches(SettingsScript()))
        {
            var literal = JsonSerializer.Deserialize<string>($"\"{match.Groups[1].Value}\"")!;
            if (!Untranslated.Contains(literal)) strings.Add(literal);
        }

        return strings;
    }

    private static Dictionary<string, string> ReadTable(string language)
    {
        using var stream = File.OpenRead(SourcePath("Configuration", "Strings", $"{language}.json"));
        return JsonSerializer.Deserialize<Dictionary<string, string>>(stream)!;
    }

    /// <summary>
    /// The settings page script's sources (web/settings), read instead of the bundled
    /// configPage.js so the checks see the code as written.
    /// </summary>
    private static string SettingsScript()
    {
        var files = Directory.GetFiles(RepositoryPath("web", "settings"), "*.js", SearchOption.AllDirectories);
        Assert.NotEmpty(files);
        return string.Join("\n", files.Order(StringComparer.Ordinal).Select(File.ReadAllText));
    }

    private static string SourcePath(params string[] parts) => RepositoryPath(["EditorsChoicePlugin", .. parts]);

    private static string RepositoryPath(params string[] parts)
    {
        for (var directory = new DirectoryInfo(AppContext.BaseDirectory); directory is not null; directory = directory.Parent)
        {
            if (File.Exists(Path.Combine(directory.FullName, "EditorsChoicePlugin.sln")))
            {
                return Path.Combine([directory.FullName, .. parts]);
            }
        }

        throw new DirectoryNotFoundException("The repository root was not found above the test output.");
    }

    [GeneratedRegex(@"\s+")]
    private static partial Regex Whitespace();

    [GeneratedRegex("%s")]
    private static partial Regex Placeholder();

    [GeneratedRegex(@"\b(?:t|translatable)\(\s*""((?:[^""\\]|\\.)*)""")]
    private static partial Regex TranslatedLiteral();

    [GeneratedRegex(@"const translatedLanguages = new Set\(\[([^\]]*)\]\)")]
    private static partial Regex TranslatedLanguages();

    [GeneratedRegex(@"""([^""]+)""")]
    private static partial Regex QuotedString();
}
