const transporter = require('../config/mailer');

const templates = {
  google_account_created: () => ({
    subject: "Your account is ready",
    message: "Your account was created using Google sign-in. You can now sign in with Google.",
  }),
  file_uploaded: ({ filename } = {}) => ({
    subject: "File uploaded",
    message: `Your file "${filename ?? "file"}" was uploaded.`,
  }),

  file_renamed: ({ oldName, newName } = {}) => ({
    subject: "File renamed",
    message: `Your file "${oldName ?? "file"}" was renamed to "${newName ?? "a new name"}".`,
  }),

  file_deleted: ({ filename } = {}) => ({
    subject: "File deleted",
    message: `Your file "${filename ?? "file"}" was deleted.`,
  }),

  profile_name_updated: () => ({
    subject: "Profile updated",
    message: "Your profile name was changed.",
  }),

  avatar_updated: () => ({
    subject: "Profile picture updated",
    message: "Your profile picture was changed.",
  }),

  password_changed: () => ({
    subject: "Password changed",
    message: "Your account password was changed.",
  }),

  password_reset: () => ({
    subject: "Password reset",
    message: "Your account password was reset.",
  }),

  totp_enabled: () => ({
    subject: "Two-factor authentication enabled",
    message: "Two-factor authentication was enabled for your account.",
  }),

  totp_disabled: () => ({
    subject: "Two-factor authentication disabled",
    message: "Two-factor authentication was disabled for your account.",
  }),

  api_key_created: ({ name } = {}) => ({
    subject: "API key created",
    message: `An API key${name ? ` named "${name}"` : ""} was created for your account.`,
  }),

  api_key_revoked: ({ name } = {}) => ({
    subject: "API key revoked",
    message: `An API key${name ? ` named "${name}"` : ""} was revoked for your account.`,
  }),
};

async function sendNotification(user, { event, details }) {
    const template = templates[event];
    if (typeof template !== "function") {
      throw new Error(`Unknown notification event: ${event}`);
    }
    
    const { subject, message } = template(details);

    const escapeHtml = (text) =>
      String(text)
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#39;");

    await transporter.sendMail({
        to: user.email,
        subject,
        text: `${message}\n\nIf you didn't make this change, contact support.`,
        html: `<p>${escapeHtml(message)}</p><p>If you didn't make this change, contact support</p>`
    });
}

module.exports = sendNotification;