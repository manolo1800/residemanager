import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { Resend } from "resend";

export interface SendPasswordResetEmailParams {
  to: string;
  fullName: string;
  code: string;
  expiresInMinutes: number;
}

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private readonly resend: Resend | null;
  private readonly fromEmail: string;

  constructor(private readonly configService: ConfigService) {
    const apiKey = (
      this.configService.get<string>("RESEND_API_KEY") ||
      process.env.RESEND_API_KEY ||
      ""
    ).trim();

    this.fromEmail = (
      this.configService.get<string>("EMAIL") ||
      process.env.EMAIL ||
      "noreplay@residemanager.com"
    ).trim();

    if (apiKey) {
      this.resend = new Resend(apiKey);
    } else {
      this.resend = null;
      this.logger.warn(
        "RESEND_API_KEY is not configured in environment. Emails will be logged only."
      );
    }
  }

  async sendPasswordResetEmail(
    params: SendPasswordResetEmailParams
  ): Promise<{ id?: string; sent: boolean }> {
    const { to, fullName, code, expiresInMinutes } = params;

    const subject = `Código de recuperación de contraseña: ${code} — ResideManager`;
    const html = `
      <!DOCTYPE html>
      <html lang="es">
      <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <title>Recuperación de Contraseña</title>
      </head>
      <body style="margin:0;padding:0;background-color:#f4f4f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#111111;">
        <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background-color:#f4f4f5;padding:40px 16px;">
          <tr>
            <td align="center">
              <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="max-width:520px;background-color:#ffffff;border:1px solid #e4e4e7;padding:40px 32px;">
                <tr>
                  <td style="padding-bottom:24px;border-bottom:1px solid #e4e4e7;">
                    <span style="font-size:11px;font-weight:700;letter-spacing:0.2em;text-transform:uppercase;color:#111111;">
                      / RESIDEMANAGER
                    </span>
                  </td>
                </tr>
                <tr>
                  <td style="padding-top:28px;padding-bottom:16px;">
                    <h1 style="margin:0;font-size:22px;font-weight:600;color:#111111;letter-spacing:-0.02em;">
                      Recuperación de contraseña
                    </h1>
                  </td>
                </tr>
                <tr>
                  <td style="padding-bottom:24px;font-size:14px;line-height:1.6;color:#3f3f46;">
                    Hola <strong>${fullName || "Usuario"}</strong>,<br/><br/>
                    Hemos recibido una solicitud para restablecer la contraseña de tu cuenta en <strong>ResideManager</strong>. Introduce el siguiente código de <strong>8 caracteres</strong> en la ventana de recuperación:
                  </td>
                </tr>
                <tr>
                  <td align="center" style="padding:16px 0 24px 0;">
                    <div style="display:inline-block;background-color:#111111;color:#ffffff;font-family:'Courier New',Courier,monospace;font-size:28px;font-weight:700;letter-spacing:0.3em;padding:18px 28px;border-radius:4px;">
                      ${code}
                    </div>
                  </td>
                </tr>
                <tr>
                  <td style="padding-bottom:24px;font-size:13px;line-height:1.6;color:#52525b;background-color:#fafafa;padding:16px;border-left:3px solid #10b981;">
                    ⏱ <strong>Tiempo de validez:</strong> Este código es válido únicamente por <strong>${expiresInMinutes} minutos</strong>. Si el tiempo expira, puedes solicitar el reenvío de un nuevo código desde la pantalla de recuperación.
                  </td>
                </tr>
                <tr>
                  <td style="padding-top:20px;font-size:12px;line-height:1.5;color:#71717a;border-top:1px solid #e4e4e7;">
                    Si no solicitaste este cambio de contraseña, puedes ignorar este correo de forma segura; tu contraseña actual permanecerá sin cambios.
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `;

    const text = `Hola ${fullName || "Usuario"},\n\nTu código de recuperación de contraseña de 8 caracteres para ResideManager es: ${code}\n\nEste código tiene una validez de ${expiresInMinutes} minutos.\n\nSi no solicitaste este código, ignora este mensaje.`;

    if (!this.resend) {
      this.logger.log(
        `[DEV EMAIL] Password reset code for ${to}: ${code} (valid ${expiresInMinutes}m)`
      );
      return { sent: false };
    }

    try {
      const { data, error } = await this.resend.emails.send({
        from: `ResideManager <${this.fromEmail}>`,
        to: [to],
        subject,
        html,
        text,
      });

      if (error) {
        this.logger.warn(
          `Resend returned error sending to ${to} from ${this.fromEmail}: ${error.message} (${error.name}). Code: ${code}`
        );
        return { sent: false };
      }

      this.logger.log(
        `Password reset email sent to ${to} via Resend (id: ${data?.id})`
      );
      return { id: data?.id, sent: true };
    } catch (err: any) {
      this.logger.error(
        `Failed to send password reset email via Resend to ${to}: ${err?.message || err}`
      );
      return { sent: false };
    }
  }
}
