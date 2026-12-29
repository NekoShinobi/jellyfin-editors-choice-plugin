using MediaBrowser.Common.Plugins;
using EditorsChoicePlugin.Configuration;
using EditorsChoicePlugin.Helpers;
using MediaBrowser.Model.Plugins;
using MediaBrowser.Common.Configuration;
using MediaBrowser.Model.Serialization;
using System.Globalization;
using Microsoft.Extensions.Logging;
using MediaBrowser.Model.Configuration;
using MediaBrowser.Controller.Configuration;

namespace EditorsChoicePlugin;

public class Plugin : BasePlugin<PluginConfiguration>, IHasWebPages
{
    private readonly ILogger _logger;
    public IServiceProvider ServiceProvider { get; }

    public IServerConfigurationManager ServerConfigurationManager { get; }

    public Plugin(IApplicationPaths applicationPaths, IXmlSerializer xmlSerializer, ILogger<Plugin> logger, IServiceProvider serviceProvider, IServerConfigurationManager serverConfigurationManager) : base(applicationPaths, xmlSerializer)
    {
        Instance = this;
        _logger = logger;
        ServiceProvider = serviceProvider;
        ServerConfigurationManager = serverConfigurationManager;
    }
    public override string Name => "EditorsChoice";

    public override Guid Id => Guid.Parse("70bb2ec1-f19e-46b5-b49a-942e6b96ebae");

    public override string Description => base.Description;

    public static Plugin? Instance { get; private set; } = null!;

    /// <summary>
    /// Languages with a settings page translation in Configuration/Strings. Keep in sync
    /// with translatedLanguages in web/settings/i18n.js.
    /// </summary>
    public static IReadOnlyList<string> SettingsLanguages { get; } = ["de", "es", "fr", "it", "ja", "pt", "ru", "zh"];

    /// <inheritdoc />
    public override void OnUninstalling()
    {
        FrontendRegistration.Unregister(ApplicationPaths, _logger);
        base.OnUninstalling();
    }

    public IEnumerable<PluginPageInfo> GetPages()
    {
        var pages = new List<PluginPageInfo> {
            new PluginPageInfo {
                Name = this.Name,
                DisplayName = "Editor's Choice",
                EnableInMainMenu = true,
                MenuSection = "plugins",
                MenuIcon = "star",
                EmbeddedResourcePath = string.Format(CultureInfo.InvariantCulture, "{0}.Configuration.configPage.html", GetType().Namespace)
            },
            new PluginPageInfo {
                Name = "EditorsChoice.Configuration.js",
                EmbeddedResourcePath = string.Format(CultureInfo.InvariantCulture, "{0}.Configuration.configPage.js", GetType().Namespace)
            }
        };
        // The settings page fetches only the table for the viewer's language.
        pages.AddRange(SettingsLanguages.Select(language => new PluginPageInfo {
            Name = string.Format(CultureInfo.InvariantCulture, "EditorsChoice.Strings.{0}.json", language),
            EmbeddedResourcePath = string.Format(CultureInfo.InvariantCulture, "{0}.Configuration.Strings.{1}.json", GetType().Namespace, language)
        }));
        return pages;
    }
}
