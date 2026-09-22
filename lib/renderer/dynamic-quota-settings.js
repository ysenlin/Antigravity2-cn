    // Returns null only when no quota, conversation, or permission rule matches.
    function translateQuotaSettingsRules(valNorm) {
        if (/^You have used some of your weekly limit, it will fully refresh in (.+?).?$/i.test(valNorm)) {
            return valNorm.replace(/^You have used some of your weekly limit, it will fully refresh in (.+?).?$/i, (match, span) => {
                return "您已使用部分每周限额，将在 " + translateTimeSpan(span) + " 后完全刷新。";
            });
        } else if (/^You have (\d+) conversations? in progress\. Updating will cancel (?:them|it) and you'll need to manually restart (?:them|it)\.$/i.test(valNorm)) {
            return valNorm.replace(/^You have (\d+) conversations? in progress\. Updating will cancel (?:them|it) and you'll need to manually restart (?:them|it)\.$/i, (match, count) => {
                return "您有 " + count + " 个正在进行的会话。更新会将其取消，之后需要手动重新启动。";
            });
        } else if (/^You have used some of your 5-hour limit, it will fully refresh in (.+?).?$/i.test(valNorm)) {
            return valNorm.replace(/^You have used some of your 5-hour limit, it will fully refresh in (.+?).?$/i, (match, span) => {
                return "您已使用部分 5 小时限额，将在 " + translateTimeSpan(span) + " 后完全刷新。";
            });
        } else if (/^You have hit your 5-hour limit, so the weekly limit does not currently apply\. Your 5-hour limit will refresh in (.+?)(?:\.)?$/i.test(valNorm)) {
            return valNorm.replace(/^You have hit your 5-hour limit, so the weekly limit does not currently apply\. Your 5-hour limit will refresh in (.+?)(?:\.)?$/i, (match, span) => {
                return "您已达到 5 小时限额，因此当前不适用每周限额。您的 5 小时限额将在 " + translateTimeSpan(span) + " 后刷新。";
            });
        } else if (/^You have hit your 5-hour limit, it will refresh in (.+?)\. If on a supported paid plan, you can use AI credits in the interim\.?$/i.test(valNorm)) {
            return valNorm.replace(/^You have hit your 5-hour limit, it will refresh in (.+?)\. If on a supported paid plan, you can use AI credits in the interim\.?$/i, (match, span) => {
                return "您已达到 5 小时限额，将在 " + translateTimeSpan(span) + " 后刷新。如果您使用受支持的付费方案，可在此期间使用 AI 额度。";
            });
        } else if (/^You have hit your weekly limit, (?:it refreshes|it will refresh) in (.+?)\. If on a supported paid plan, you can use AI credits in the interim or upgrade to a higher tier\.?$/i.test(valNorm)) {
            return valNorm.replace(/^You have hit your weekly limit, (?:it refreshes|it will refresh) in (.+?)\. If on a supported paid plan, you can use AI credits in the interim or upgrade to a higher tier\.?$/i, (match, span) => {
                return "您已达到每周限额，将在 " + translateTimeSpan(span) + " 后刷新。如果您使用受支持的付费方案，可在此期间使用 AI 额度或升级到更高级别方案。";
            });
        } else if (/^You have hit your weekly limit, (?:it refreshes|it will refresh) in (.+?)\. If on a supported paid plan, you can use AI credits in the interim\.?$/i.test(valNorm)) {
            return valNorm.replace(/^You have hit your weekly limit, (?:it refreshes|it will refresh) in (.+?)\. If on a supported paid plan, you can use AI credits in the interim\.?$/i, (match, span) => {
                return "您已达到每周限额，将在 " + translateTimeSpan(span) + " 后刷新。如果您使用受支持的付费方案，可在此期间使用 AI 额度。";
            });
        } else if (
            /Your (?:plan's )?baseline quota will refresh (?:on|in)/i.test(valNorm) ||
            /You need (?:at least \d+|more) AI Credits to send messages/i.test(valNorm) ||
            /To continue using this model now, enable AI Credit overages/i.test(valNorm)
        ) {
            let res = valNorm;
            res = res.replace(/You need (at least (\d+)|more) AI Credits to send messages\. To continue using (.+?) now, purchase more AI Credits\./gi, (m, needType, count, model) => {
                const isThisModel = /^this model$/i.test(model.trim());
                const modelText = isThisModel ? "此模型" : (/\w/.test(model[0]) ? " " + model.trim() : model.trim());
                if (count) {
                    return "您需要至少 " + count + " 个 AI 额度才能发送消息。若要立即继续使用" + modelText + "，请购买更多 AI 额度。";
                }
                return "您需要更多 AI 额度才能发送消息。若要立即继续使用" + modelText + "，请购买更多 AI 额度。";
            });
            res = res.replace(/Your (plan's )?baseline quota will refresh on ([^.]+?)(?:\.|$)/gi, (m, hasPlan, time) => {
                return (hasPlan ? "您的计划基准配额将在 " : "您的基准配额将在 ") + time.trim() + " 刷新。";
            });
            res = res.replace(/Your (plan's )?baseline quota will refresh in ([^.]+?)(?:\.|$)/gi, (m, hasPlan, span) => {
                return (hasPlan ? "您的计划基准配额将在 " : "您的基准配额将在 ") + translateTimeSpan(span.trim()) + " 后刷新。";
            });
            res = res.replace(/To continue using this model now, enable AI Credit overages\.?/gi, "若要立即继续使用此模型，请启用 AI 额度超量使用。");
            res = res.replace(/Upgrade to Pro for more quota\.?/gi, "升级到 Pro 获取更多配额。");
            res = res.replace(/。 +/g, "。").trim();
            if (res !== valNorm) return res;
        } else if (/^(?:Resets|Refreshes) in (.+?)$/i.test(valNorm)) {
            return valNorm.replace(/^(?:Resets|Refreshes) in (.+?)$/i, (match, span) => {
                const action = /^Resets/i.test(match) ? "重置" : "刷新";
                return translateTimeSpan(span).trim() + "后" + action;
            });
        } else if (/^Learn more about (.+)$/i.test(valNorm)) {
            return valNorm.replace(/^Learn more about (.+)$/i, (match, p) => {
                let translatedPreset = p;
                if (p.toLowerCase() === 'default') translatedPreset = "默认";
                else if (p.toLowerCase() === 'full machine') translatedPreset = "全机访问";
                else if (p.toLowerCase() === 'turbo mode') translatedPreset = "极速模式";
                else if (p.toLowerCase() === 'custom') translatedPreset = "自定义";
                return "了解更多关于 " + translatedPreset + " 的信息";
            });
        } else if (/^Allow rerunning (.+?)\?$/i.test(valNorm)) {
            return valNorm.replace(/^Allow rerunning (.+?)\?$/i, (match, task) => {
                return "是否允许重新运行 " + task + "？";
            });
        } else if (/^Yes, and always allow '(.+)' in this project$/i.test(valNorm)) {
            return valNorm.replace(/^Yes, and always allow '(.+)' in this project$/i, (match, cmd) => {
                return "是，且在此项目中始终允许运行 '" + cmd + "'";
            });
        } else if (/^Yes, and always allow '(.+)' when not in a project$/i.test(valNorm)) {
            return valNorm.replace(/^Yes, and always allow '(.+)' when not in a project$/i, (match, cmd) => {
                return "是，且在非项目内时始终允许运行 '" + cmd + "'";
            });
        } else if (/^Yes, and always allow when not in a project$/i.test(valNorm)) {
            return valNorm.replace(/^Yes, and always allow when not in a project$/i, (match) => {
                return "是，且在非项目内时始终允许";
            });
        } else if (/^Yes, and always allow '(.+)'$/i.test(valNorm)) {
            return valNorm.replace(/^Yes, and always allow '(.+)'$/i, (match, cmd) => {
                return "是，且始终允许运行 '" + cmd + "'";
            });
        }
        return null;
    }
