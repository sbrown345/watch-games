import Toybox.Application;
import Toybox.Lang;
import Toybox.WatchUi;

class SkylineApp extends Application.AppBase {
    function initialize() {
        AppBase.initialize();
    }

    function getInitialView() as [WatchUi.Views] or [WatchUi.Views, WatchUi.InputDelegates] {
        var view = new SkylineView();
        return [view, new SkylineDelegate(view)];
    }
}
