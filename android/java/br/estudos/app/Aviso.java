package br.estudos.app;

import android.app.*;
import android.content.*;

/** Avisos na hora marcada: fim do bloco e hora de estudar. Ficam anotados para voltar depois que o celular reinicia. */
public class Aviso extends BroadcastReceiver {
    static SharedPreferences notas(Context c) { return c.getSharedPreferences("avisos", 0); }

    static PendingIntent toque(Context c, int id, String titulo, String texto) {
        Intent i = new Intent(c, Aviso.class).setAction("br.estudos.app.AVISO").putExtra("id", id).putExtra("titulo", titulo).putExtra("texto", texto);
        return PendingIntent.getBroadcast(c, id, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    static void agendar(Context c, int id, long quando, String titulo, String texto) {
        notas(c).edit().putString("" + id, quando + "\n" + titulo + "\n" + texto).apply();
        AlarmManager a = c.getSystemService(AlarmManager.class);
        if (android.os.Build.VERSION.SDK_INT < 31 || a.canScheduleExactAlarms()) a.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, quando, toque(c, id, titulo, texto));
        else a.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, quando, toque(c, id, titulo, texto));
    }

    static void cancelar(Context c, int id) {
        notas(c).edit().remove("" + id).apply();
        c.getSystemService(AlarmManager.class).cancel(toque(c, id, "", ""));
    }

    @Override public void onReceive(Context c, Intent i) {
        if (Intent.ACTION_BOOT_COMPLETED.equals(i.getAction())) {
            for (java.util.Map.Entry<String, ?> e : notas(c).getAll().entrySet()) {
                String[] p = e.getValue().toString().split("\n", 3);
                if (Long.parseLong(p[0]) > System.currentTimeMillis()) agendar(c, Integer.parseInt(e.getKey()), Long.parseLong(p[0]), p[1], p[2]);
            }
            return;
        }
        int id = i.getIntExtra("id", 0);
        notas(c).edit().remove("" + id).apply();
        NotificationManager n = c.getSystemService(NotificationManager.class);
        n.createNotificationChannel(new NotificationChannel("estudos", "Avisos de estudo", NotificationManager.IMPORTANCE_HIGH));
        PendingIntent abrir = PendingIntent.getActivity(c, 0, new Intent(c, Principal.class), PendingIntent.FLAG_IMMUTABLE);
        n.notify(id, new Notification.Builder(c, "estudos").setSmallIcon(R.drawable.aviso).setColor(0xFF0D4350)
            .setContentTitle(i.getStringExtra("titulo")).setContentText(i.getStringExtra("texto")).setContentIntent(abrir).setAutoCancel(true).build());
    }
}
