const assert = require('node:assert/strict');
const fs = require('node:fs');
const test = require('node:test');
const vm = require('node:vm');
const { patchFrontendSource2290 } = require('../lib/frontend-source-2290');

for (const [version, path] of [['2.35.1', process.env.AG_FRONTEND_2351_SOURCE], ['2.35.2', process.env.AG_FRONTEND_2352_SOURCE]]) {
    test(`${version} verification copy preserves the verification link and retry action`, { skip: !path }, () => {
        const source = patchFrontendSource2290(fs.readFileSync(path, 'utf8'));
        const match = /var (\w+)=\(\{productName:a,ineligibleReason:b="",verificationUrl:c,appealInfo:d,onRetryAuth:f,onOpenFeedback:g\}\)=>\{/.exec(source);
        assert.ok(match);
        const next = source.indexOf(';var ', match.index + match[0].length);
        assert.ok(next > match.index);
        const createElement = (type, props, ...children) => ({ type, props, children });
        const render = vm.runInNewContext(source.slice(match.index, next) + ';' + match[1], {
            E: { createElement }, sx: 'icon', rx: 'icon', lJ: 'button',
        });
        const onRetryAuth = () => {};
        const verificationUrl = 'https://example.com/verify';
        const result = render({ productName: 'Test Product', verificationUrl, onRetryAuth });
        const walk = node => [node, ...(node?.children ?? []).flatMap(walk)];
        const nodes = walk(result);
        assert.ok(nodes.includes('完成账号验证后即可使用 Test Product'));
        assert.ok(nodes.includes('请验证账号，然后重新登录以继续。详情请参阅'));
        assert.ok(nodes.some(node => node?.props?.href === verificationUrl && node.children[0] === '验证'));
        assert.ok(nodes.some(node => node?.props?.href === 'https://antigravity.google/docs/faq'
            && node.children[0] === '常见问题解答'));
        assert.ok(nodes.some(node => node?.props?.onClick === onRetryAuth && node.children[0] === '重新登录'));

        const appealUrl = 'https://example.com/appeal';
        const appeal = walk(render({ productName: 'Test Product', verificationUrl,
            appealInfo: { url: appealUrl, linkText: 'Custom appeal' }, onRetryAuth }));
        assert.ok(appeal.some(node => node?.props?.href === appealUrl && node.children[0] === 'Custom appeal'));
        assert.ok(appeal.some(node => node?.props?.onClick === onRetryAuth && node.children[0] === '使用其他账号继续'));
    });

    test(`${version} account plan description translates the known copy and preserves unknown descriptions`, { skip: !path }, () => {
        const source = patchFrontendSource2290(fs.readFileSync(path, 'utf8'));
        const account = /\bJ=([^;]*?upgradeSubscriptionText.*?),L=k===/.exec(source);
        const usage = /\bm=([^;]*?upgradeSubscriptionText.*?)\s*;if\(!\w+\.get\("useAICredits"\)\)/.exec(source);
        assert.ok(account && usage);
        const helper = require('../lib/frontend-text').buildFrontendTextSource();
        for (const [english, expected] of [
            ['You are subscribed to the best Google AI plan.', '您已订阅最高级别的 Google AI 套餐。'],
            ['Other plan details', 'Other plan details'],
            ['', ''],
        ]) {
            const details = { userTier: { upgradeSubscriptionText: english } };
            for (const match of [account, usage]) {
                assert.equal(vm.runInNewContext(helper + '\n(' + match[1] + ')', {
                    g: details, c: details,
                }), expected);
            }
        }
    });
}
