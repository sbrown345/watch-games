import Toybox.Lang;
import Toybox.WatchUi;

class SkylineDelegate extends WatchUi.BehaviorDelegate {
    var mView as SkylineView;

    function initialize(view as SkylineView) {
        BehaviorDelegate.initialize();
        mView = view;
    }

    function onSelect() as Boolean {
        mView.press();
        return true;
    }
}
