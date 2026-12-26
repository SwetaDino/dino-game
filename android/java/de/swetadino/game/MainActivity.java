package de.swetadino.game;

import android.app.Activity;
import android.app.UiModeManager;
import android.content.res.Configuration;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.util.Log;
import android.view.InputDevice;
import android.view.KeyEvent;
import android.view.MotionEvent;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.HashSet;
import java.util.Set;

// Shows the web game that is packed into the app and passes on the buttons of the remote control or gamepad
public class MainActivity extends Activity {
    // Not a real address, every file comes out of the app
    private static final String HOST = "dino.invalid";

    private WebView web;
    private SwingSensor swings;
    // The gamepad that pressed the last button
    private volatile int lastDevice = -1;
    private final Set<String> held = new HashSet<>();
    // Directions of the stick or the cross that are pressed right now
    private final Set<String> stick = new HashSet<>();

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        // Without this a black bar stays beside the camera of a phone
        if (Build.VERSION.SDK_INT >= 28) {
            WindowManager.LayoutParams window = getWindow().getAttributes();
            window.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            getWindow().setAttributes(window);
        }
        web = new WebView(this);
        web.setBackgroundColor(0xFFD4E8F5);
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setDomStorageEnabled(true);
        web.getSettings().setMediaPlaybackRequiresUserGesture(false);
        web.getSettings().setAllowFileAccess(false);
        web.getSettings().setAllowContentAccess(false);
        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                return open(request.getUrl());
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return !HOST.equals(request.getUrl().getHost());
            }
        });
        // Only the game inside the app is ever loaded here, see shouldOverrideUrlLoading
        web.addJavascriptInterface(new Object() {
            @JavascriptInterface
            public void rumble(int ms) {
                shake(ms);
            }
        }, "dinoApp");
        setContentView(web);
        swings = new SwingSensor(this, () -> runOnUiThread(() -> web.evaluateJavascript("window.dinoSwing && dinoSwing()", null)));
        UiModeManager mode = (UiModeManager) getSystemService(UI_MODE_SERVICE);
        boolean tv = mode.getCurrentModeType() == Configuration.UI_MODE_TYPE_TELEVISION;
        web.loadUrl("https://" + HOST + "/index.html" + (wiiConnected() ? "?tv=wii" : tv ? "?tv" : ""));
    }

    private WebResourceResponse open(Uri url) {
        String path = url.getPath();
        if (HOST.equals(url.getHost()) && path != null) {
            try {
                return new WebResourceResponse(type(path), "utf-8", getAssets().open("www" + path));
            } catch (IOException missing) {
                // Answered below
            }
        }
        return new WebResourceResponse("text/plain", "utf-8", 404, "Not found", null, new ByteArrayInputStream(new byte[0]));
    }

    private static String type(String path) {
        if (path.endsWith(".html")) return "text/html";
        if (path.endsWith(".js")) return "text/javascript";
        if (path.endsWith(".css")) return "text/css";
        if (path.endsWith(".mp3")) return "audio/mpeg";
        if (path.endsWith(".m4a")) return "audio/mp4";
        if (path.endsWith(".png")) return "image/png";
        if (path.endsWith(".svg")) return "image/svg+xml";
        return "application/octet-stream";
    }

    // The names are the ones src/remote.ts knows
    private static String button(int code) {
        switch (code) {
            case KeyEvent.KEYCODE_DPAD_UP: return "up";
            case KeyEvent.KEYCODE_DPAD_DOWN: return "down";
            case KeyEvent.KEYCODE_DPAD_LEFT: return "left";
            case KeyEvent.KEYCODE_DPAD_RIGHT: return "right";
            case KeyEvent.KEYCODE_DPAD_CENTER:
            case KeyEvent.KEYCODE_ENTER:
            case KeyEvent.KEYCODE_NUMPAD_ENTER:
            case KeyEvent.KEYCODE_BUTTON_A: return "ok";
            case KeyEvent.KEYCODE_BACK:
            case KeyEvent.KEYCODE_ESCAPE:
            case KeyEvent.KEYCODE_BUTTON_B: return "back";
            case KeyEvent.KEYCODE_MEDIA_PREVIOUS:
            case KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE:
            case KeyEvent.KEYCODE_BUTTON_X: return "ability";
            case KeyEvent.KEYCODE_MEDIA_NEXT:
            case KeyEvent.KEYCODE_BUTTON_L1:
            case KeyEvent.KEYCODE_BUTTON_R1:
            case KeyEvent.KEYCODE_BUTTON_Y: return "switch";
            case KeyEvent.KEYCODE_MENU:
            case KeyEvent.KEYCODE_BUTTON_START:
            case KeyEvent.KEYCODE_BUTTON_SELECT: return "menu";
            default: return null;
        }
    }

    private void shake(int ms) {
        InputDevice device = InputDevice.getDevice(lastDevice);
        if (device == null) return;
        Vibrator motor = device.getVibrator();
        boolean works = motor.hasVibrator();
        Log.d("Dino", "Rumble " + ms + " ms on " + device.getName() + ": " + works);
        if (!works) return;
        long length = Math.max(1, Math.min(ms, 1000));
        if (Build.VERSION.SDK_INT >= 26) motor.vibrate(VibrationEffect.createOneShot(length, 255));
        else motor.vibrate(length);
    }

    // So the game explains the right buttons from the beginning
    private static boolean wiiConnected() {
        for (int id : InputDevice.getDeviceIds()) if (fromWiiRemote(InputDevice.getDevice(id))) return true;
        return false;
    }

    private static boolean fromWiiRemote(InputDevice device) {
        return device != null && device.getName().startsWith("Nintendo Wii Remote");
    }

    // Android has no names for some buttons of the Wii Remote, so these are the numbers of the Linux driver
    private static String wiiButton(int scanCode) {
        switch (scanCode) {
            case 305: // B, the trigger on the back
            case 257: // 1
                return "ability";
            case 258: // 2
            case 412: // minus
                return "switch";
            case 407: // plus
                return "menu";
            case 316: // home
                return "back";
            default: return null;
        }
    }

    @Override
    public boolean dispatchKeyEvent(KeyEvent event) {
        String key = fromWiiRemote(event.getDevice()) ? wiiButton(event.getScanCode()) : null;
        if (key == null) key = button(event.getKeyCode());
        if (fromWiiRemote(event.getDevice()) && event.getRepeatCount() == 0) Log.d("Dino", "Wii button " + event.getScanCode() + " " + (event.getAction() == KeyEvent.ACTION_DOWN ? "down" : "up") + ": " + key);
        if (key == null) return super.dispatchKeyEvent(event);
        lastDevice = event.getDeviceId();
        // Only who plays with a Wii Remote is asked about debugging
        if (event.getAction() == KeyEvent.ACTION_DOWN && fromWiiRemote(event.getDevice())) swings.start();
        if (event.getAction() == KeyEvent.ACTION_DOWN && event.getRepeatCount() == 0) send(key, true);
        if (event.getAction() == KeyEvent.ACTION_UP) send(key, false);
        return true;
    }

    @Override
    public boolean dispatchGenericMotionEvent(MotionEvent event) {
        if (!event.isFromSource(InputDevice.SOURCE_JOYSTICK) || event.getAction() != MotionEvent.ACTION_MOVE) {
            return super.dispatchGenericMotionEvent(event);
        }
        // The camera and the motion sensors of a Wii Remote look like sticks, only the Nunchuk really has one
        if (fromWiiRemote(event.getDevice()) && !event.getDevice().getName().endsWith("Nunchuk")) return true;
        float x = strongest(event, MotionEvent.AXIS_X, MotionEvent.AXIS_HAT_X);
        float y = strongest(event, MotionEvent.AXIS_Y, MotionEvent.AXIS_HAT_Y);
        lean("left", x < -0.5f);
        lean("right", x > 0.5f);
        lean("up", y < -0.5f);
        lean("down", y > 0.5f);
        return true;
    }

    private static float strongest(MotionEvent event, int stickAxis, int crossAxis) {
        float a = event.getAxisValue(stickAxis);
        float b = event.getAxisValue(crossAxis);
        return Math.abs(a) > Math.abs(b) ? a : b;
    }

    private void lean(String key, boolean on) {
        if (on ? stick.add(key) : stick.remove(key)) send(key, on);
    }

    private void send(String key, boolean down) {
        if (down) held.add(key);
        // The press happened somewhere else, for example in the menu of the TV
        else if (!held.remove(key)) return;
        web.evaluateJavascript("window.dinoKey ? dinoKey('" + key + "'," + down + ",'" + (fromWiiRemote(InputDevice.getDevice(lastDevice)) ? "wii" : "remote") + "') : '" + (key.equals("back") ? "exit" : "") + "'", answer -> {
            if (down && "\"exit\"".equals(answer)) finish();
        });
    }

    @Override
    public void onWindowFocusChanged(boolean focused) {
        super.onWindowFocusChanged(focused);
        if (!focused) return;
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
            | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
            | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
    }

    @Override
    protected void onPause() {
        // Otherwise the dino keeps walking after you come back
        for (String key : held.toArray(new String[0])) send(key, false);
        stick.clear();
        web.onPause();
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
    }

    @Override
    protected void onStop() {
        swings.stop();
        super.onStop();
    }

    @Override
    protected void onDestroy() {
        web.destroy();
        super.onDestroy();
    }
}
