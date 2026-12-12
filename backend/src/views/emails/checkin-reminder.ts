// Pengingat check-in H-1, dikirim otomatis oleh cron (lihat services/reminder.service.ts).
export const checkInReminderTemplate = `
<div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;color:#1f2937">
  <h2 style="margin:0 0 4px">eNap<span style="color:#c2410c">.</span></h2>
  <p style="color:#6b7280;margin:0 0 24px">Pengingat check-in</p>

  <p>Halo {{guestName}},</p>
  <p>Check-in kamu di <b>{{propertyName}}</b> tinggal sebentar lagi: <b>{{checkIn}}</b>. Berikut detailnya supaya perjalananmu lancar.</p>

  <table style="width:100%;border-collapse:collapse;font-size:14px;margin:16px 0">
    <tr><td style="padding:6px 0;color:#6b7280">No. booking</td><td style="text-align:right"><b>{{orderNumber}}</b></td></tr>
    <tr><td style="padding:6px 0;color:#6b7280">Alamat</td><td style="text-align:right">{{propertyAddress}}</td></tr>
    <tr><td style="padding:6px 0;color:#6b7280">Kamar</td><td style="text-align:right">{{roomName}}</td></tr>
    <tr><td style="padding:6px 0;color:#6b7280">Check-in</td><td style="text-align:right">{{checkIn}}</td></tr>
    <tr><td style="padding:6px 0;color:#6b7280">Check-out</td><td style="text-align:right">{{checkOut}}</td></tr>
    <tr><td style="padding:6px 0;color:#6b7280">Tamu</td><td style="text-align:right">{{guests}} orang · {{nights}} malam</td></tr>
  </table>

  <h3 style="font-size:15px;margin:24px 0 8px">Tata cara check-in</h3>
  <p style="white-space:pre-line;font-size:14px;margin:0;background:#f8f9ff;padding:12px;border-radius:8px">{{checkInInstructions}}</p>

  <h3 style="font-size:15px;margin:24px 0 8px">Aturan properti</h3>
  <p style="white-space:pre-line;font-size:14px;margin:0;background:#f8f9ff;padding:12px;border-radius:8px">{{houseRules}}</p>

  <p style="margin:24px 0 0">
    <a href="{{orderUrl}}" style="display:inline-block;background:#c2410c;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none">Lihat detail pesanan</a>
  </p>

  <p style="color:#9ca3af;font-size:12px;margin-top:32px">Email ini dikirim otomatis oleh eNap.</p>
</div>
`;
