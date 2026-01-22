package com.kredensir.amade;

import android.Manifest;
import android.content.ContentResolver;
import android.content.ContentUris;
import android.content.Context;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.media.AudioManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.PowerManager;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.provider.MediaStore;
import android.util.Log;
import android.view.KeyEvent;
import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;
import com.getcapacitor.BridgeActivity;
import org.json.JSONArray;
import org.json.JSONObject;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.atomic.AtomicBoolean;

public class MainActivity extends BridgeActivity {
    private Handler longPressHandler = new Handler(Looper.getMainLooper());
    private Runnable longPressRunnable;
    private boolean isLongPressProcessed = false;
    private static final int PERMISSION_CODE = 101;
    private static final String TAG = "AmadeNative";
    
    private Handler retryHandler = new Handler(Looper.getMainLooper());
    private static final AtomicBoolean isScanning = new AtomicBoolean(false);
    private final Map<Long, String> artCacheMap = new HashMap<>();
    private long lastScanTime = 0;
    private static final long SCAN_COOLDOWN_MS = 15 * 60 * 1000; // 15 minutes

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
    }

    @Override
    public boolean onKeyDown(int keyCode, KeyEvent event) {
        if (keyCode == KeyEvent.KEYCODE_VOLUME_UP || keyCode == KeyEvent.KEYCODE_VOLUME_DOWN) {
            PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
            if (pm != null && pm.isInteractive()) {
                // Screen is ON: Let the system handle volume normally
                return super.onKeyDown(keyCode, event);
            }

            // Screen is OFF: Intercept for long-press skip
            if (event.getRepeatCount() == 0) {
                isLongPressProcessed = false;
                if (longPressRunnable != null) longPressHandler.removeCallbacks(longPressRunnable);
                longPressRunnable = () -> {
                    isLongPressProcessed = true;
                    String action = (keyCode == KeyEvent.KEYCODE_VOLUME_UP) ? "next" : "prev";
                    Log.i(TAG, "Hardware Skip: " + action);
                    vibrateNative(100);
                    
                    // Direct JS call for skip
                    sendSkipToJS(action);
                };
                longPressHandler.postDelayed(longPressRunnable, 600);
            }
            return true; // Block system from beeping or showing volume UI while screen is off
        }
        return super.onKeyDown(keyCode, event);
    }

    @Override
    public boolean onKeyUp(int keyCode, KeyEvent event) {
        if (keyCode == KeyEvent.KEYCODE_VOLUME_UP || keyCode == KeyEvent.KEYCODE_VOLUME_DOWN) {
            PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
            if (pm != null && pm.isInteractive()) {
                return super.onKeyUp(keyCode, event);
            }

            if (longPressRunnable != null) {
                longPressHandler.removeCallbacks(longPressRunnable);
                longPressRunnable = null;
            }

            if (isLongPressProcessed) {
                return true; 
            } else {
                // Short press: Manually adjust volume when screen is off
                AudioManager am = (AudioManager) getSystemService(Context.AUDIO_SERVICE);
                if (am != null) {
                    am.adjustStreamVolume(AudioManager.STREAM_MUSIC, 
                        (keyCode == KeyEvent.KEYCODE_VOLUME_UP) ? AudioManager.ADJUST_RAISE : AudioManager.ADJUST_LOWER, 
                        AudioManager.FLAG_SHOW_UI);
                }
                return true;
            }
        }
        return super.onKeyUp(keyCode, event);
    }

    private void sendSkipToJS(String action) {
        runOnUiThread(() -> {
            if (bridge != null && bridge.getWebView() != null) {
                // High-priority global function call
                String script = "window.skipFromNative && window.skipFromNative('" + action + "');";
                bridge.getWebView().evaluateJavascript(script, null);
            }
        });
    }

    private void vibrateNative(int duration) {
        Vibrator v = (Vibrator) getSystemService(Context.VIBRATOR_SERVICE);
        if (v != null) {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                v.vibrate(VibrationEffect.createOneShot(duration, VibrationEffect.DEFAULT_AMPLITUDE));
            } else {
                v.vibrate(duration);
            }
        }
    }

    @Override
    public void onResume() {
        super.onResume();
        checkAndRequestPermissions();
    }

    private void checkAndRequestPermissions() {
        List<String> perms = new ArrayList<>();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            if (ContextCompat.checkSelfPermission(this, Manifest.permission.READ_MEDIA_AUDIO) != PackageManager.PERMISSION_GRANTED) perms.add(Manifest.permission.READ_MEDIA_AUDIO);
            if (ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) perms.add(Manifest.permission.POST_NOTIFICATIONS);
        } else if (ContextCompat.checkSelfPermission(this, Manifest.permission.READ_EXTERNAL_STORAGE) != PackageManager.PERMISSION_GRANTED) {
            perms.add(Manifest.permission.READ_EXTERNAL_STORAGE);
        }
        if (!perms.isEmpty()) {
            ActivityCompat.requestPermissions(this, perms.toArray(new String[0]), PERMISSION_CODE);
        } else {
            startDelayedScan(2000);
        }
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == PERMISSION_CODE) scanMusicNative();
    }

    private synchronized void startDelayedScan(int ms) {
        retryHandler.removeCallbacksAndMessages(null);
        retryHandler.postDelayed(this::scanMusicNative, ms);
    }

    public void scanMusicNative() {
        if (isScanning.getAndSet(true)) return;
        
        long now = System.currentTimeMillis();
        if (now - lastScanTime < SCAN_COOLDOWN_MS) {
            Log.i(TAG, "Scan skipped: Cooldown active");
            isScanning.set(false);
            return;
        }

        new Thread(() -> {
            try {
                ContentResolver cr = getContentResolver();
                String[] proj = { MediaStore.Audio.Media._ID, MediaStore.Audio.Media.TITLE, MediaStore.Audio.Media.ARTIST, MediaStore.Audio.Media.ALBUM, MediaStore.Audio.Media.ALBUM_ID, MediaStore.Audio.Media.DATA };
                Cursor cursor = cr.query(MediaStore.Audio.Media.EXTERNAL_CONTENT_URI, proj, MediaStore.Audio.Media.IS_MUSIC + "!=0", null, null);
                if (cursor != null && cursor.moveToFirst()) {
                    int idCol = cursor.getColumnIndexOrThrow(MediaStore.Audio.Media._ID);
                    int titleCol = cursor.getColumnIndexOrThrow(MediaStore.Audio.Media.TITLE);
                    int artistCol = cursor.getColumnIndexOrThrow(MediaStore.Audio.Media.ARTIST);
                    int albumCol = cursor.getColumnIndexOrThrow(MediaStore.Audio.Media.ALBUM);
                    int albumIdCol = cursor.getColumnIndexOrThrow(MediaStore.Audio.Media.ALBUM_ID);
                    int dataCol = cursor.getColumnIndexOrThrow(MediaStore.Audio.Media.DATA);
                    Uri artworkBase = Uri.parse("content://media/external/audio/albumart");
                    JSONArray batch = new JSONArray();
                    int count = 0;
                    do {
                        JSONObject song = new JSONObject();
                        song.put("id", cursor.getString(idCol));
                        song.put("title", cursor.getString(titleCol));
                        song.put("artist", cursor.getString(artistCol));
                        song.put("album", cursor.getString(albumCol));
                        song.put("path", "file://" + cursor.getString(dataCol));
                        long albId = cursor.getLong(albumIdCol);
                        String cp = getCachedArtworkPath(ContentUris.withAppendedId(artworkBase, albId), albId);
                        if (cp != null) song.put("cover", cp);
                        batch.put(song);
                        count++;
                        if (count >= 50) {
                            deliverBatch(batch, false);
                            batch = new JSONArray();
                            count = 0;
                            Thread.sleep(150);
                        }
                    } while (cursor.moveToNext());
                    if (batch.length() > 0) deliverBatch(batch, true);
                    cursor.close();
                    lastScanTime = System.currentTimeMillis();
                }
            } catch (Exception e) {
                Log.e(TAG, "Scan Error", e);
            } finally {
                isScanning.set(false);
            }
        }).start();
    }

    private void deliverBatch(final JSONArray batch, final boolean isLast) {
        final String results = batch.toString().replace("'", "\\'");
        runOnUiThread(() -> {
            if (bridge != null && bridge.getWebView() != null) {
                String script = "window.dispatchEvent(new CustomEvent('nativeMusicBatch', { detail: { songs: " + results + ", isLast: " + isLast + " } }));";
                bridge.getWebView().evaluateJavascript(script, null);
            }
        });
    }

    private String getCachedArtworkPath(Uri uri, long albumId) {
        if (artCacheMap.containsKey(albumId)) return artCacheMap.get(albumId);
        File cacheDir = new File(getExternalCacheDir(), "covers");
        if (!cacheDir.exists()) cacheDir.mkdirs();
        File cf = new File(cacheDir, "c_" + albumId + ".jpg");
        if (cf.exists()) {
            String p = "file://" + cf.getAbsolutePath();
            artCacheMap.put(albumId, p);
            return p;
        }
        try (InputStream is = getContentResolver().openInputStream(uri)) {
            if (is != null) {
                Bitmap b = BitmapFactory.decodeStream(is);
                if (b != null) {
                    try (FileOutputStream fos = new FileOutputStream(cf)) {
                        b.compress(Bitmap.CompressFormat.JPEG, 70, fos);
                        String p = "file://" + cf.getAbsolutePath();
                        artCacheMap.put(albumId, p);
                        return p;
                    }
                }
            }
        } catch (Exception ignored) {}
        return null;
    }
}
