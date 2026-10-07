    // Returns null only when no announcement, deprecation, or availability rule matches.
    function translateAnnouncementRules(valNorm) {
        const recommendation = valNorm.match(/^Start using (Gemini \d+(?:\.\d+)* Flash), our best Flash model\.$/);
        if (recommendation) return '开始使用 ' + recommendation[1] + '，我们最出色的 Flash 模型。';
        // 1. 弃用通知标题：如 "Gemini 3.6 & 3.7 Flash Deprecation" -> "Gemini 3.6 & 3.7 Flash 版本弃用通知"
        if (/^(.+?)\s+Deprecation$/i.test(valNorm)) {
            return valNorm.replace(/^(.+?)\s+Deprecation$/i, (match, subject) => {
                return subject.trim() + " 版本弃用通知";
            });
        }

        // 2. 停用切换引导：如 "Make sure you are using Gemini 3.8 Flash! We will be turning down Gemini 3.6 Flash and Gemini 3.7 Flash shortly."
        if (/^Make sure you are using\s+(.+?)!\s*We will be turning down\s+(.+?)\s+shortly\.?$/i.test(valNorm)) {
            return valNorm.replace(/^Make sure you are using\s+(.+?)!\s*We will be turning down\s+(.+?)\s+shortly\.?$/i, (match, target, retiring) => {
                return "请确保您正在使用 " + target.trim() + "！我们即将停用 " + retiring.trim() + "。";
            });
        }

        // 3. 复合通知（上线 + 停用过渡）：
        // "Sonnet 5.5 is now available on paid Pro and Ultra plans. Third-party model access will no longer be available on your current plan starting on November 2, 2026."
        if (/^(.+?\s+is now available\b.*?)\.\s+(.+?\s+will no longer be available.*?starting on\s+.+?\.?)$/i.test(valNorm)) {
            const match = valNorm.match(/^(.+?\s+is now available\b.*?)\.\s+(.+?\s+will no longer be available.*?starting on\s+.+?\.?)$/i);
            if (match) {
                const part1 = translateAnnouncementRules(match[1]);
                const part2 = translateAnnouncementRules(match[2]);
                if (part1 && part2) {
                    const glue = part1.endsWith("。") ? "" : "。";
                    return part1 + glue + part2;
                }
            }
        }

        // 4. 从 Antigravity 中移除通知：
        // 如 "GPT-OSS will be removed from Antigravity on November 2, 2026." -> "GPT-OSS 将于 2026 年 11 月 2 日从 Antigravity 中移除。"
        if (/^(.+?)\s+will be removed from Antigravity on\s+(.+?)\.?$/i.test(valNorm)) {
            return valNorm.replace(/^(.+?)\s+will be removed from Antigravity on\s+(.+?)\.?$/i, (match, subject, date) => {
                return subject.trim() + " 将于 " + date.trim() + " 从 Antigravity 中移除。";
            });
        }

        // 5. 不再可用通知：
        // 如 "Third-party model access will no longer be available on your current plan starting on November 2, 2026."
        // -> "自 2026 年 11 月 2 日起，您当前的计划将不再支持访问第三方模型。"
        if (/^Third-party model access will no longer be available on your current plan starting on\s+(.+?)\.?$/i.test(valNorm)) {
            return valNorm.replace(/^Third-party model access will no longer be available on your current plan starting on\s+(.+?)\.?$/i, (match, date) => {
                const dateClean = date.trim();
                const datePart = /^November\s+2,\s+2026$/i.test(dateClean) ? "2026 年 11 月 2 日起，" : dateClean + " 起，";
                return "自 " + datePart + "您当前的计划将不再支持访问第三方模型。";
            });
        }
        if (/^(.+?)\s+will no longer be available on your current plan starting on\s+(.+?)\.?$/i.test(valNorm)) {
            return valNorm.replace(/^(.+?)\s+will no longer be available on your current plan starting on\s+(.+?)\.?$/i, (match, subject, date) => {
                const dateClean = date.trim();
                const datePart = /^November\s+2,\s+2026$/i.test(dateClean) ? "2026 年 11 月 2 日起，" : dateClean + " 起，";
                return "自 " + datePart + "您当前的计划将不再支持 " + subject.trim() + "。";
            });
        }
        if (/^(.+?)\s+will no longer be available starting on\s+(.+?)\.?$/i.test(valNorm)) {
            return valNorm.replace(/^(.+?)\s+will no longer be available starting on\s+(.+?)\.?$/i, (match, subject, date) => {
                return subject.trim() + " 将自 " + date.trim() + " 起不再可用。";
            });
        }

        // 6. 新模型/特性上线通知：
        // 如 "New Models Available" -> "新模型现已可用"
        if (/^New Models?\s+Available$/i.test(valNorm)) {
            return "新模型现已可用";
        }
        // 如 "Claude Opus 5.5 and Claude Sonnet 5.5 now available in your plan!"
        if (/^(.+?)\s+(?:now available|is now available|are now available)\s+in your plan(!?)$/i.test(valNorm)) {
            return valNorm.replace(/^(.+?)\s+(?:now available|is now available|are now available)\s+in your plan(!?)$/i, (match, subject, exclam) => {
                return subject.trim() + " 现已加入您的订阅计划" + (exclam ? "！" : "。");
            });
        }
        // 如 "Sonnet 5.5 is now available on paid Pro and Ultra plans." -> "Sonnet 5.5 现已向付费 Pro 和 Ultra 计划开放。"
        if (/^(.+?)\s+is now available on paid Pro and Ultra plans\.?$/i.test(valNorm)) {
            return valNorm.replace(/^(.+?)\s+is now available on paid Pro and Ultra plans\.?$/i, (match, subject) => {
                return subject.trim() + " 现已向付费 Pro 和 Ultra 计划开放。";
            });
        }
        if (/^(.+?)\s+is now available on paid (.+?)\s+plans\.?$/i.test(valNorm)) {
            return valNorm.replace(/^(.+?)\s+is now available on paid (.+?)\s+plans\.?$/i, (match, subject, plans) => {
                return subject.trim() + " 现已向付费 " + plans.trim() + " 计划开放。";
            });
        }
        // 如 "Gemini 3.6 Flash is now available" -> "Gemini 3.6 Flash 现已可用"
        if (/^(.+?)\s+is now available\.?$/i.test(valNorm)) {
            return valNorm.replace(/^(.+?)\s+is now available\.?$/i, (match, subject) => {
                return subject.trim() + " 现已可用";
            });
        }

        // 7. 宣传文案体验对比：
        // 如 "The same fast Flash experience, now more efficient and higher quality."
        if (/^The same fast (.+?) experience,\s*now more efficient and higher quality\.?$/i.test(valNorm)) {
            return valNorm.replace(/^The same fast (.+?) experience,\s*now more efficient and higher quality\.?$/i, (match, feature) => {
                return "保持相同的快速 " + feature.trim() + " 体验，现在效率更高、质量更好。";
            });
        }

        // 8. 正在弃用 / 已弃用通知：
        // 如 "Google3 projects are being deprecated. Select a CitC workspace instead."
        // -> "Google3 项目已弃用。请选择 CitC 工作区。"
        if (/^(.+?)\s+(?:are|is) being deprecated\.\s*(.+?)\s+instead\.?$/i.test(valNorm)) {
            return valNorm.replace(/^(.+?)\s+(?:are|is) being deprecated\.\s*(.+?)\s+instead\.?$/i, (match, subject, recommendation) => {
                let rec = recommendation.trim();
                rec = rec.replace(/^Select\s+/i, '选择 ');
                rec = rec.replace(/^Use\s+/i, '使用 ');
                return subject.trim() + " 已弃用。请" + (rec.startsWith('选择') || rec.startsWith('使用') ? rec : "改用 " + rec) + "。";
            });
        }
        if (/^(.+?)\s+(?:are|is) being deprecated\.?$/i.test(valNorm)) {
            return valNorm.replace(/^(.+?)\s+(?:are|is) being deprecated\.?$/i, (match, subject) => {
                return subject.trim() + " 已弃用。";
            });
        }
        if (/^(.+?)\s+(?:have|has) been deprecated\.?$/i.test(valNorm)) {
            return valNorm.replace(/^(.+?)\s+(?:have|has) been deprecated\.?$/i, (match, subject) => {
                return subject.trim() + " 已被弃用。";
            });
        }

        // 9. 停运/下线公告：
        // 如 "Support for Gemini 1.5 Pro will end on October 31, 2026." -> "对 Gemini 1.5 Pro 的支持将于 October 31, 2026 终止。"
        if (/^Support for\s+(.+?)\s+will end on\s+(.+?)\.?$/i.test(valNorm)) {
            return valNorm.replace(/^Support for\s+(.+?)\s+will end on\s+(.+?)\.?$/i, (match, subject, date) => {
                return "对 " + subject.trim() + " 的支持将于 " + date.trim() + " 终止。";
            });
        }
        if (/^(.+?)\s+will be (?:shut down|sunset) on\s+(.+?)\.?$/i.test(valNorm)) {
            return valNorm.replace(/^(.+?)\s+will be (?:shut down|sunset) on\s+(.+?)\.?$/i, (match, subject, date) => {
                return subject.trim() + " 将于 " + date.trim() + " 停止服务。";
            });
        }

        return null;
    }
