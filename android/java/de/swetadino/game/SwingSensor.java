package de.swetadino.game;

import android.content.Context;
import android.util.Base64;
import android.util.Log;
import java.io.DataInputStream;
import java.io.EOFException;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.math.BigInteger;
import java.net.InetSocketAddress;
import java.net.Socket;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.KeyFactory;
import java.security.KeyPairGenerator;
import java.security.interfaces.RSAPrivateCrtKey;
import java.security.spec.PKCS8EncodedKeySpec;
import javax.crypto.Cipher;

// Notices when you swing a Wii Remote.
// Android passes only its buttons on to apps, not the motion sensor. The debugging service of this
// device (adbd) may read the sensor, so the game connects to that service on the device itself.
// You allow this once on the screen. The only thing ever run there is COMMAND.
class SwingSensor implements Runnable {
    private static final String TAG = "Dino";
    private static final int PORT = 5555;
    // Waits for the motion sensor and prints its numbers until it is gone
    private static final String COMMAND = "while true; do"
        + " E=$(getevent -lp 2>/dev/null | awk '/add device/{d=$NF} /Nintendo Wii Remote Accelerometer/{print d}');"
        + " if [ -n \"$E\" ]; then echo ready; getevent $E; fi; sleep 2; done";

    private static final int CNXN = 0x4e584e43;
    private static final int AUTH = 0x48545541;
    private static final int OPEN = 0x4e45504f;
    private static final int OKAY = 0x59414b4f;
    private static final int WRTE = 0x45545257;
    private static final int CLSE = 0x45534c43;

    // 100 is the pull of the earth. A swing is clearly stronger, holding still is not.
    private static final double SWING = 230;
    private static final double CALM = 170;
    private static final long PAUSE_MS = 380;

    private final Context context;
    private final Runnable onSwing;
    private Socket socket;
    private Thread thread;
    // True while the question is on the screen
    private volatile boolean asking;

    private final int[] force = new int[3];
    private boolean armed = true;
    private long lastSwing;

    SwingSensor(Context context, Runnable onSwing) {
        this.context = context;
        this.onSwing = onSwing;
    }

    synchronized void start() {
        if (thread != null) return;
        thread = new Thread(this, "swing");
        thread.start();
    }

    // The question about debugging covers the game, that must not end the connection it is about
    synchronized void stop() {
        if (asking) return;
        close();
        thread = null;
    }

    private synchronized void close() {
        try {
            if (socket != null) socket.close();
        } catch (IOException ignored) {
            // It is gone anyway
        }
        socket = null;
    }

    @Override
    public void run() {
        Socket mine = new Socket();
        synchronized (this) {
            socket = mine;
        }
        try {
            // Never leaves this device
            mine.connect(new InetSocketAddress("127.0.0.1", PORT), 2000);
            mine.setTcpNoDelay(true);
            talk(new DataInputStream(mine.getInputStream()), mine.getOutputStream());
        } catch (IOException | GeneralSecurityException | RuntimeException e) {
            Log.i(TAG, "No swing sensor: " + e);
        } finally {
            asking = false;
            try {
                mine.close();
            } catch (IOException ignored) {
                // It is gone anyway
            }
            synchronized (this) {
                if (Thread.currentThread() == thread) thread = null;
            }
        }
    }

    private void talk(DataInputStream in, OutputStream out) throws IOException, GeneralSecurityException {
        RSAPrivateCrtKey key = key();
        boolean signed = false;
        StringBuilder line = new StringBuilder();
        send(out, CNXN, 0x01000000, 4096, "host::dino\0".getBytes(StandardCharsets.UTF_8));
        while (true) {
            byte[] head = new byte[24];
            in.readFully(head);
            ByteBuffer h = ByteBuffer.wrap(head).order(ByteOrder.LITTLE_ENDIAN);
            int command = h.getInt();
            int first = h.getInt();
            h.getInt();
            int length = h.getInt();
            if (length < 0 || length > 1 << 20) throw new IOException("Bad length");
            byte[] data = new byte[length];
            in.readFully(data);
            if (command == AUTH && first == 1) {
                if (!signed) {
                    signed = true;
                    send(out, AUTH, 2, 0, sign(key, data));
                } else {
                    Log.i(TAG, "Asking for permission on the screen");
                    asking = true;
                    send(out, AUTH, 3, 0, publicKey(key));
                }
            } else if (command == CNXN) {
                asking = false;
                Log.i(TAG, "Connected to the debugging service");
                send(out, OPEN, 1, 0, ("shell:" + COMMAND + "\0").getBytes(StandardCharsets.UTF_8));
            } else if (command == WRTE) {
                send(out, OKAY, 1, first, new byte[0]);
                for (byte b : data) {
                    if (b == '\n') {
                        read(line.toString().trim());
                        line.setLength(0);
                    } else if (line.length() < 200) {
                        line.append((char) b);
                    }
                }
            } else if (command == CLSE) {
                throw new EOFException("Closed");
            }
        }
    }

    // Lines look like "0003 0004 ffffffd8": kind, axis, value
    private void read(String line) {
        if (line.equals("ready")) {
            Log.i(TAG, "Swing sensor found");
            return;
        }
        String[] parts = line.split(" +");
        if (parts.length != 3) return;
        try {
            int kind = Integer.parseInt(parts[0], 16);
            int axis = Integer.parseInt(parts[1], 16) - 3;
            if (kind == 3 && axis >= 0 && axis < 3) force[axis] = (int) Long.parseLong(parts[2], 16);
            else if (kind == 0) judge();
        } catch (NumberFormatException ignored) {
            // Not a line of numbers
        }
    }

    private void judge() {
        double strength = Math.sqrt((double) force[0] * force[0] + (double) force[1] * force[1] + (double) force[2] * force[2]);
        long now = System.currentTimeMillis();
        if (strength < CALM) armed = true;
        if (strength < SWING || !armed || now - lastSwing < PAUSE_MS) return;
        armed = false;
        lastSwing = now;
        Log.i(TAG, "Swing " + Math.round(strength));
        onSwing.run();
    }

    private static void send(OutputStream out, int command, int a, int b, byte[] data) throws IOException {
        int sum = 0;
        for (byte x : data) sum += x & 0xff;
        ByteBuffer message = ByteBuffer.allocate(24 + data.length).order(ByteOrder.LITTLE_ENDIAN);
        message.putInt(command).putInt(a).putInt(b).putInt(data.length).putInt(sum).putInt(~command).put(data);
        out.write(message.array());
        out.flush();
    }

    // The key of this installation. It stays in the private folder of the app and out of backups.
    private RSAPrivateCrtKey key() throws IOException, GeneralSecurityException {
        File file = new File(context.getNoBackupFilesDir(), "adb.key");
        byte[] bytes;
        if (file.exists()) {
            bytes = new byte[(int) file.length()];
            try (DataInputStream in = new DataInputStream(new FileInputStream(file))) {
                in.readFully(bytes);
            }
        } else {
            KeyPairGenerator generator = KeyPairGenerator.getInstance("RSA");
            generator.initialize(2048);
            bytes = generator.generateKeyPair().getPrivate().getEncoded();
            try (FileOutputStream out = new FileOutputStream(file)) {
                out.write(bytes);
            }
        }
        return (RSAPrivateCrtKey) KeyFactory.getInstance("RSA").generatePrivate(new PKCS8EncodedKeySpec(bytes));
    }

    // The token already counts as a SHA-1 hash, so only the header of one is put in front
    private static byte[] sign(RSAPrivateCrtKey key, byte[] token) throws GeneralSecurityException {
        byte[] header = {0x30, 0x21, 0x30, 0x09, 0x06, 0x05, 0x2b, 0x0e, 0x03, 0x02, 0x1a, 0x05, 0x00, 0x04, 0x14};
        Cipher cipher = Cipher.getInstance("RSA/ECB/PKCS1Padding");
        cipher.init(Cipher.ENCRYPT_MODE, key);
        cipher.update(header);
        return cipher.doFinal(token);
    }

    // The format of the debugging service: size, -1/n mod 2^32, n, 2^4096 mod n, exponent
    private static byte[] publicKey(RSAPrivateCrtKey key) {
        BigInteger n = key.getModulus();
        BigInteger word = BigInteger.ONE.shiftLeft(32);
        ByteBuffer data = ByteBuffer.allocate(524).order(ByteOrder.LITTLE_ENDIAN);
        data.putInt(64);
        data.putInt(word.subtract(n.modInverse(word)).intValue());
        data.put(littleEndian(n));
        data.put(littleEndian(BigInteger.ONE.shiftLeft(4096).mod(n)));
        data.putInt(key.getPublicExponent().intValue());
        return (Base64.encodeToString(data.array(), Base64.NO_WRAP) + " dino@game\0").getBytes(StandardCharsets.UTF_8);
    }

    private static byte[] littleEndian(BigInteger number) {
        byte[] big = number.toByteArray();
        byte[] little = new byte[256];
        for (int i = 0; i < 256 && i < big.length; i++) little[i] = big[big.length - 1 - i];
        return little;
    }
}
