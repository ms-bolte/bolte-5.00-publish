using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using Nop.Services.Helpers;
using Nop.Core;
using Nop.Services.Configuration;
using Nop.Services.Localization;
using Nop.Services.Plugins;
using Nop.Services.ScheduleTasks;
using Nop.Services.Cms;
using Nop.Web.Framework.Menu;
using System.Linq;
using Nop.Services.Common;
using Nop.Web.Framework.Infrastructure;
using NopSolr.Plugin.Core.Model;
using NopSolr.Plugin.Core.Search.Components;

namespace NopSolr.Plugin.Core.Search
{
    /// <summary>
    /// Google Analytics plugin
    /// </summary>
    public class NopSolrCorePlugin : BasePlugin ,IWidgetPlugin
    {
        #region Fields
            private readonly ILocalizationService _localizationService;
            private readonly IWebHelper _webHelper;
            private readonly ISettingService _settingService;
            private readonly IScheduleTaskService _scheduleTaskService;
            private readonly IStoreContext _storeContext;
        #endregion

        #region Ctor

        public NopSolrCorePlugin(ILocalizationService localizationService,
            IWebHelper webHelper,
            ISettingService settingService,
            IScheduleTaskService scheduleTaskService,
            IStoreContext storeContext
            )
        {
            _localizationService = localizationService;
            _webHelper = webHelper;
            _settingService = settingService;
            _scheduleTaskService = scheduleTaskService;
            _storeContext = storeContext;
        }

        #endregion

        #region Methods

        public override string GetConfigurationPageUrl()
        {
            return $"{_webHelper.GetStoreLocation()}Admin/NopSolrCoreSearchConfigure/Configure";
        }

        /// <summary>
        /// Install plugin
        /// </summary>
        /// <returns>A task that represents the asynchronous operation</returns>
        public override async Task InstallAsync()
        {
            await base.InstallAsync();
        }

        /// <summary>
        /// Uninstall plugin
        /// </summary>
        /// <returns>A task that represents the asynchronous operation</returns>
        public override async Task UninstallAsync()
        {
            await base.UninstallAsync();
        }


        public async Task ManageSiteMapAsync(AdminMenuItem rootNode)
        {
            var Node2 = new AdminMenuItem()
            {
                SystemName = "plugin.nopsolr.core.search",
                Title = (await _localizationService.GetResourceAsync("Plugins.Menu.NopSolr.Search")).ToString(),
                Url = $"{_webHelper.GetStoreLocation()}Admin/NopSolrCoreSearchConfigure/Configure",
                Visible = true,
                IconClass = "nav-icon far fa-dot-circle"
            };

            var pluginNode = rootNode.ChildNodes.FirstOrDefault(x => x.SystemName == "plugin.nopsolr.core");
            if (pluginNode != null)
            {
                pluginNode.ChildNodes.Add(Node2);
            }
        }

        public async Task<IList<string>> GetWidgetZonesAsync()
        {
            var AllowedWidgetZones = new List<string>();
            var store = await _storeContext.GetCurrentStoreAsync();
            var Setting = await _settingService.LoadSettingAsync<NopSolrCoreSearchSetting>(store.Id);

            var widgetZone = !string.IsNullOrEmpty(Setting.WidgetZone)
                ? Setting.WidgetZone
                : PublicWidgetZones.LeftSideColumnBefore;

            var widgetZoneSearch = !string.IsNullOrEmpty(Setting.WidgetZoneSearch)
                ? Setting.WidgetZoneSearch
                : PublicWidgetZones.ProductSearchPageBeforeResults;

            AllowedWidgetZones.Add(widgetZone);
            AllowedWidgetZones.Add(widgetZoneSearch);

            return AllowedWidgetZones;
        }

        public Type GetWidgetViewComponent(string widgetZone)
        {
            return typeof(WidgetsNopSolrPluginSearchComponent);
        }

        #endregion

        /// <summary>
        /// Gets a value indicating whether to hide this plugin on the widget list page in the admin area
        /// </summary>
        public bool HideInWidgetList => false;
    }
}