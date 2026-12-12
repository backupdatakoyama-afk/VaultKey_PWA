/* VaultKey PWA integration. Vault contents stay in the original encrypted store. */
(() => {
    'use strict';
    let installPrompt = null;
    const buttons = () => [document.getElementById('pwa-install-btn'), document.getElementById('pwa-auth-install-btn')].filter(Boolean);
    const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
    const setStatus = (message) => {
        const status = document.getElementById('pwa-status');
        if (status) status.textContent = message;
    };
    function refreshButtons() {
        for (const button of buttons()) {
            button.classList.toggle('hidden', standalone());
            button.textContent = installPrompt ? 'この端末にインストール' : 'インストール方法を見る';
        }
    }
    window.addEventListener('beforeinstallprompt', event => {
        event.preventDefault();
        installPrompt = event;
        refreshButtons();
    });
    window.addEventListener('appinstalled', () => {
        installPrompt = null;
        for (const button of buttons()) button.classList.add('hidden');
    });
    async function install() {
        if (installPrompt) {
            const prompt = installPrompt;
            installPrompt = null;
            try {
                await prompt.prompt();
                await prompt.userChoice;
            } catch (error) {
                console.warn('Install prompt unavailable', error);
            }
            refreshButtons();
            return;
        }
        let message;
        if (location.protocol === 'file:') {
            message = 'このHTMLを直接開いた状態ではインストールできません。付属の手順書に沿ってファイル一式をGitHub Pagesなどへ設置し、https://で始まる公開URLを開いてください。';
        } else if (/iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) {
            message = 'SafariでこのURLを開き、共有ボタンから「ホーム画面に追加」を選びます。「Webアプリとして開く」が表示された場合はオンにして追加してください。';
        } else if (/Android/.test(navigator.userAgent)) {
            message = 'ChromeでこのURLを開き、右上の「⋮」から「アプリをインストール」または「ホーム画面に追加」を選んでください。項目がない場合は、すでにインストール済みでないか確認してから再読み込みしてください。';
        } else {
            message = 'ChromeまたはEdgeでこのURLを開き、アドレス欄右側のインストールアイコンから追加します。見当たらない場合はブラウザのメニュー内のアプリ／インストール項目を確認してください。表示名はブラウザにより異なります。';
        }
        document.getElementById('pwa-help-message').textContent = message;
        document.getElementById('pwa-help').showModal();
    }
    async function start() {
        for (const button of buttons()) button.addEventListener('click', install);
        refreshButtons();
        if (!window.isSecureContext || location.protocol === 'file:') {
            setStatus('インストールするにはHTTPSの公開URLで開いてください。');
            return;
        }
        if (!('serviceWorker' in navigator)) {
            setStatus('このブラウザではオフライン起動に対応していません。');
            return;
        }
        try {
            const registration = await navigator.serviceWorker.register('./sw.js', {scope: './', updateViaCache: 'none'});
            const ready = () => setStatus('オフラインで利用できます。');
            navigator.serviceWorker.addEventListener('controllerchange', ready);
            navigator.serviceWorker.ready.then(ready);
            function observe(worker) {
                if (!worker) return;
                worker.addEventListener('statechange', () => {
                    if (worker.state === 'installed' && navigator.serviceWorker.controller) {
                        setStatus('更新版の準備ができました。全画面を閉じて開き直すと反映されます。');
                    } else if (worker.state === 'redundant' && !registration.active) {
                        setStatus('オフライン準備に失敗しました。通信を確認し、再読み込みしてください。');
                    }
                });
            }
            if (registration.waiting) setStatus('更新版があります。全画面を閉じて開き直すと反映されます。');
            observe(registration.installing);
            registration.addEventListener('updatefound', () => observe(registration.installing));
        } catch (error) {
            console.warn('Offline setup failed', error);
            setStatus('オフライン準備に失敗しました。通信と設置ファイルを確認し、再読み込みしてください。');
        }
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
    else start();
})();
