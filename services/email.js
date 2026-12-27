import log from '../utils/log.js';

import nodemailer from 'nodemailer';
import { join } from 'node:path';
import pug from 'pug';

const logger = log.createLogger('share-the-load-email');

class EmailService {

    constructor(from, nodemailerConfig, templatesDir) {
        this._from = from;
        this._templatesDir = templatesDir;
        this._transport = nodemailer.createTransport(nodemailerConfig);
    }

    send(to, subject, text, html) {
        return new Promise((resolve, reject) => {
            var params = {
                from: this._from,
                to: to,
                subject: subject,
                text: text
            };

            if (html) {
                params.html = html;
            }

            this._transport.sendMail(params, function (err, res) {
                if (err) {
                    logger.error("Email delivery failed");
                    reject(err);
                } else {
                    logger.debug("Email sent successfully!");
                    resolve(res);
                }
            });
        });
    }

    async sendMail(to, subject, tplName, locals) {
        const root = join(this._templatesDir, tplName);
        const html = pug.renderFile(join(root, 'html.pug'), locals);
        const text = pug.renderFile(join(root, 'text.pug'), locals);
        return this.send(to, subject, text, html);
    }
}

export default EmailService;
