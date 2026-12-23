import Toybox.Graphics;
import Toybox.Lang;
import Toybox.System;
import Toybox.WatchUi;

const TOWERS = 13;
const CAR = 5;

// A city that stands still behind a train that doesn't. (:slow) paints every window in every frame.
// (:fast) paints the city into a buffer once and copies that.
class SkylineView extends WatchUi.View {
    (:fast) private var mCity as BufferedBitmap?;

    function initialize() { View.initialize(); }

    function press() as Void {}

    function onUpdate(dc as Dc) as Void {
        showCity(dc);
        drawTrain(dc);
        drawClock(dc);
        WatchUi.requestUpdate();
    }

    (:slow)
    private function showCity(dc as Dc) as Void {
        drawCity(dc);
    }

    (:fast)
    private function showCity(dc as Dc) as Void {
        var city = mCity;
        if (city == null) {
            city = Graphics.createBufferedBitmap({ :width => dc.getWidth(), :height => dc.getHeight() }).get() as BufferedBitmap;
            drawCity(city.getDc());
            mCity = city;
        }
        dc.drawBitmap(0, 0, city);
    }

    private function drawCity(dc as Dc) as Void {
        var w = dc.getWidth();
        var h = dc.getHeight();
        dc.setColor(0x000055, 0x000055);
        dc.clear();
        dc.setColor(0xFFFFAA, Graphics.COLOR_TRANSPARENT);
        dc.fillCircle(w * 74 / 100, h * 24 / 100, w * 7 / 100);
        drawTowers(dc, w, h * 80 / 100);
    }

    private function drawTowers(dc as Dc, w as Number, ground as Number) as Void {
        var step = w / TOWERS + 1;
        for (var i = 0; i < TOWERS; i++) {
            var tall = ground * (30 + (i * 37 + 11) % 34) / 100;
            dc.setColor(i % 2 == 0 ? 0x0055AA : 0x005555, Graphics.COLOR_TRANSPARENT);
            dc.fillRectangle(i * step, ground - tall, step, tall);
            drawWindows(dc, i, i * step, ground - tall, step, tall);
        }
        dc.setColor(0x000000, Graphics.COLOR_TRANSPARENT);
        dc.fillRectangle(0, ground, w, dc.getHeight() - ground);
    }

    private function drawWindows(dc as Dc, tower as Number, x as Number, y as Number, wide as Number, tall as Number) as Void {
        var size = wide / 6;
        dc.setColor(0xFFAA00, Graphics.COLOR_TRANSPARENT);
        for (var row = 0; (row + 1) * size * 2 < tall; row++) {
            for (var col = 0; col < 3; col++) {
                if ((tower * 7 + row * 5 + col * 3) % 4 != 0) {
                    dc.fillRectangle(x + size / 2 + col * size * 2, y + size + row * size * 2, size, size);
                }
            }
        }
    }

    private function drawTrain(dc as Dc) as Void {
        var w = dc.getWidth();
        var h = dc.getHeight();
        var car = w * 22 / 100;
        var y = h * 70 / 100;
        var x = (System.getTimer() / 6 * w / 466) % (w * 2 + car * CAR) - car * CAR;
        dc.setColor(0x555555, Graphics.COLOR_TRANSPARENT);
        dc.fillRectangle(0, y + h * 8 / 100, w, h * 2 / 100);
        for (var i = 0; i < CAR; i++) {
            var at = x + i * car;
            if (at > w || at + car < 0) { continue; }
            dc.setColor(0xFF5500, Graphics.COLOR_TRANSPARENT);
            dc.fillRectangle(at, y, car - 4, h * 8 / 100);
            dc.setColor(0xFFFFAA, Graphics.COLOR_TRANSPARENT);
            dc.fillRectangle(at + car / 8, y + h * 2 / 100, car * 3 / 5, h * 3 / 100);
        }
    }

    private function drawClock(dc as Dc) as Void {
        var now = System.getClockTime();
        dc.setColor(Graphics.COLOR_WHITE, Graphics.COLOR_TRANSPARENT);
        dc.drawText(dc.getWidth() / 2, dc.getHeight() * 82 / 100, Graphics.FONT_SMALL, now.hour.format("%02d") + ":" + now.min.format("%02d"), Graphics.TEXT_JUSTIFY_CENTER);
    }
}
