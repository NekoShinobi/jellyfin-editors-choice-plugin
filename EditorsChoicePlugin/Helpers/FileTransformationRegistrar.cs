using System.Reflection;
using System.Runtime.Loader;
using Microsoft.Extensions.Logging;
using Newtonsoft.Json.Linq;

namespace EditorsChoicePlugin.Helpers;

public static class FileTransformationRegistrar
{
    private const string PluginInterfaceTypeName = "Jellyfin.Plugin.FileTransformation.PluginInterface";
    private const string TransformationId = "b3d45a0e-3dac-4413-97df-32a13316571e";

    public static bool TryRegister(ILogger logger)
    {
        try
        {
            Assembly? assembly = FindAssembly();
            if (assembly is null)
            {
                logger.LogDebug("File Transformation plugin was not found.");
                return false;
            }

            Type? pluginInterfaceType = assembly.GetType(PluginInterfaceTypeName);
            MethodInfo? registerMethod = pluginInterfaceType?.GetMethod("RegisterTransformation");
            if (registerMethod is null)
            {
                logger.LogWarning("File Transformation registration interface was not found.");
                return false;
            }

            JObject payload = new JObject
            {
                { "id", TransformationId },
                { "fileNamePattern", "index.html" },
                { "callbackAssembly", typeof(FileTransformationRegistrar).Assembly.FullName },
                { "callbackClass", typeof(Transformations).FullName },
                { "callbackMethod", nameof(Transformations.IndexTransformation) }
            };

            object? result = registerMethod.Invoke(null, new object?[] { payload });
            if (result is false)
            {
                logger.LogWarning("File Transformation rejected the Editors Choice registration.");
                return false;
            }

            logger.LogInformation("Editors Choice registered with File Transformation.");
            return true;
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Failed to register Editors Choice with File Transformation.");
            return false;
        }
    }

    /// <summary>Undoes <see cref="TryRegister"/> when File Transformation is installed. Never throws.</summary>
    public static void Unregister(ILogger logger)
    {
        try
        {
            FindAssembly()?.GetType(PluginInterfaceTypeName)
                ?.GetMethod("RemoveTransformation", [typeof(Guid)])
                ?.Invoke(null, [Guid.Parse(TransformationId)]);
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Failed to unregister Editors Choice from File Transformation.");
        }
    }

    private static Assembly? FindAssembly() => AssemblyLoadContext.All
        .SelectMany(context => context.Assemblies)
        .FirstOrDefault(candidate =>
            candidate.FullName?.Contains(".FileTransformation", StringComparison.OrdinalIgnoreCase) ?? false);
}
