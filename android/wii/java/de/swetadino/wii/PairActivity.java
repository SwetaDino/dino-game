package de.swetadino.wii;

import android.app.Activity;
import android.bluetooth.BluetoothAdapter;
import android.bluetooth.BluetoothDevice;
import android.bluetooth.BluetoothManager;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.os.Bundle;
import android.os.Handler;
import android.util.Log;
import android.view.Gravity;
import android.view.WindowManager;
import android.widget.TextView;

// Pairs a Wii Remote. Its PIN is not text but the Bluetooth address of this box in reverse,
// as raw bytes, so nobody can type it into the settings of Android.
// Apps cannot read that address: adb passes it on as the extra "host".
public class PairActivity extends Activity {
    private static final String TAG = "WiiPair";

    private final Handler handler = new Handler();
    private BluetoothAdapter adapter;
    private TextView text;
    private byte[] pin;
    private boolean busy;
    private boolean done;

    private final BroadcastReceiver receiver = new BroadcastReceiver() {
        @Override
        public void onReceive(Context context, Intent intent) {
            BluetoothDevice device = intent.getParcelableExtra(BluetoothDevice.EXTRA_DEVICE);
            String action = String.valueOf(intent.getAction());
            if (action.equals(BluetoothAdapter.ACTION_DISCOVERY_FINISHED)) {
                if (!busy && !done) search();
                return;
            }
            if (device == null) return;
            String name = intent.getStringExtra(BluetoothDevice.EXTRA_NAME);
            if (name == null) name = device.getName();
            // Only ever touch the Wii Remote
            if (name == null || !name.startsWith("Nintendo RVL-")) return;
            if (action.equals(BluetoothDevice.ACTION_PAIRING_REQUEST)) {
                boolean sent = device.setPin(pin);
                Log.i(TAG, "PIN sent: " + sent);
                // Keeps the PIN question of the settings away
                if (isOrderedBroadcast()) abortBroadcast();
            } else if (action.equals(BluetoothDevice.ACTION_BOND_STATE_CHANGED)) {
                bondChanged(intent.getIntExtra(BluetoothDevice.EXTRA_BOND_STATE, 0));
            } else if (!busy && !done) {
                found(device);
            }
        }
    };

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        text = new TextView(this);
        text.setTextSize(34);
        text.setGravity(Gravity.CENTER);
        setContentView(text);
        adapter = ((BluetoothManager) getSystemService(BLUETOOTH_SERVICE)).getAdapter();
        String host = getIntent().getStringExtra("host");
        if (host == null || !BluetoothAdapter.checkBluetoothAddress(host.toUpperCase())) {
            show("Нет адреса приставки");
            return;
        }
        String[] parts = host.split(":");
        pin = new byte[6];
        for (int i = 0; i < 6; i++) pin[i] = (byte) Integer.parseInt(parts[5 - i], 16);
        IntentFilter filter = new IntentFilter(BluetoothDevice.ACTION_FOUND);
        filter.addAction(BluetoothDevice.ACTION_NAME_CHANGED);
        filter.addAction(BluetoothDevice.ACTION_PAIRING_REQUEST);
        filter.addAction(BluetoothDevice.ACTION_BOND_STATE_CHANGED);
        filter.addAction(BluetoothAdapter.ACTION_DISCOVERY_FINISHED);
        filter.setPriority(IntentFilter.SYSTEM_HIGH_PRIORITY - 1);
        registerReceiver(receiver, filter, Context.RECEIVER_EXPORTED);
        search();
    }

    private void search() {
        show("Нажимай красную кнопку на Wii Remote\nкаждые 3–5 секунд.\n\nИщу…");
        adapter.startDiscovery();
    }

    private void found(BluetoothDevice device) {
        busy = true;
        adapter.cancelDiscovery();
        show("Нашёл Wii Remote! Соединяю…\n\nНажимай красную кнопку дальше.");
        // The radio needs a moment after searching
        handler.postDelayed(() -> Log.i(TAG, "Pairing started: " + device.createBond()), 300);
    }

    private void bondChanged(int state) {
        Log.i(TAG, "Bond state " + state);
        if (state == BluetoothDevice.BOND_BONDED) {
            done = true;
            show("Готово! Wii Remote подключён.\n\nКрасную кнопку больше не нажимай.");
        } else if (state == BluetoothDevice.BOND_NONE) {
            busy = false;
            handler.postDelayed(this::search, 500);
        }
    }

    private void show(String message) {
        text.setText(message);
        Log.i(TAG, message.replace('\n', ' '));
    }

    @Override
    protected void onDestroy() {
        handler.removeCallbacksAndMessages(null);
        if (pin != null) unregisterReceiver(receiver);
        super.onDestroy();
    }
}
