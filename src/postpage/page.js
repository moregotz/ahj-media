import musicFile from '../media/music.mp3';
import videoFile from '../media/swag_chickens.mp4';

export default class Page {
    constructor(container) {
        this.container = container;
        this.currentUser = { id: 'me', name: 'Вы' };
        this.isRecording = false;
        this.mediaRecorder = null;
        this.audioChunks = [];
        this.audioStream = null;
        this.recordingStartTime = 0;
        this.recordingTimerInterval = null;
        this.capturedGeo = null;
        this.pendingGeoResolve = null;

        this.posts = [
            {
                type: 'text',
                text: 'Дорогой дневник, мне не передать ту боль, которую мне сегодня пришлось пережить...',
                date: '25.11.26 15:30',
                geo: { lat: 51.1234, lng: 51.1234, type: 'manual' }
            },
            {
                type: 'audio',
                src: musicFile,
                date: '25.11.26 15:32',
                geo: { lat: 51.1234, lng: 51.1234, type: 'manual' }
            },
            {
                type: 'video',
                src: videoFile,
                date: '25.11.26 15:35',
                geo: { lat: 51.1234, lng: 51.1234, type: 'manual' }
            },
        ];
    }

    init() {
        this.renderPage();
        this.bindEvents();
    }

    async getCoordinatesForPost() {
        return new Promise((resolve) => {
            if (!navigator.geolocation) {
                this.openGeoModal(resolve);
                return;
            }
            navigator.geolocation.getCurrentPosition(
                (position) => {
                    resolve({
                        lat: position.coords.latitude,
                        lng: position.coords.longitude,
                        type: 'auto'
                    });
                },
                () => {
                    this.openGeoModal(resolve);
                },
                { timeout: 5000 }
            );
        });
    }

    openGeoModal(resolve) {
        this.pendingGeoResolve = resolve;
        const modal = this.container.querySelector('#geo-modal');
        const latInput = this.container.querySelector('#manual-lat');
        const lngInput = this.container.querySelector('#manual-lng');
        const errorEl = this.container.querySelector('#geo-modal-error');

        modal.classList.remove('hidden');
        latInput.value = '';
        lngInput.value = '';
        if (errorEl) errorEl.textContent = '';
        latInput.focus();
    }

    closeGeoModal(result) {
        const modal = this.container.querySelector('#geo-modal');
        if (modal) modal.classList.add('hidden');
        const resolve = this.pendingGeoResolve;
        this.pendingGeoResolve = null;
        if (resolve) resolve(result);
    }

    handleGeoModalSave() {
        const latInput = this.container.querySelector('#manual-lat');
        const lngInput = this.container.querySelector('#manual-lng');
        const errorEl = this.container.querySelector('#geo-modal-error');

        const lat = parseFloat(latInput.value.replace(',', '.'));
        const lng = parseFloat(lngInput.value.replace(',', '.'));

        if (isNaN(lat) || isNaN(lng)) {
            if (errorEl) errorEl.textContent = 'Введите координаты!';
            return;
        }
        this.closeGeoModal({ lat, lng, type: 'manual' });
    }

    handleGeoModalCancel() {
        this.closeGeoModal(null);
    }

    getGeoStringForPost(geo) {
        if (!geo) return 'местоположение неизвестно';
        const latStr = geo.lat.toFixed(5);
        const lngStr = geo.lng.toFixed(5);
        if (geo.type === 'manual') {
            return `[${latStr}, ${lngStr}]`;
        }
        return `[${latStr}, ${lngStr}] (определено автоматически)`;
    }

    renderPage() {
        this.container.innerHTML = `
      <div class="main_page">
        <div class="feed" id="feed"></div>
        <div class="composer">
          <input type="text" class="composer__input" id="message-input" placeholder="Напишите что-нибудь..." />
          <button class="composer__btn send-btn hidden" id="send-btn">➤</button>
          <button class="composer__btn voice-btn" id="voice-btn" aria-label="Записать голосовое сообщение">🎙️</button>
        </div>
      </div>

      <div class="modal hidden" id="geo-modal">
        <div class="modal__content">
          <h3>Введите координаты вручную</h3>
          <input type="text" id="manual-lat" placeholder="Широта" />
          <input type="text" id="manual-lng" placeholder="Долгота" />
          <span class="modal__error" id="geo-modal-error"></span>
          <div class="modal__actions">
            <button id="geo-modal-save" type="button">Сохранить</button>
            <button id="geo-modal-cancel" type="button">Отмена</button>
          </div>
        </div>
      </div>
    `;
        this.feed = this.container.querySelector('#feed');
        this.messageInput = this.container.querySelector('#message-input');
        this.sendBtn = this.container.querySelector('#send-btn');
        this.voiceBtn = this.container.querySelector('#voice-btn');
        this.renderTimeline();
    }

    renderTimeline() {
        this.feed.innerHTML = '';
        this.posts.forEach(post => this.feed.appendChild(this.createPostCard(post)));
    }

    createPostCard(post) {
        const card = document.createElement('article');
        card.className = 'post';
        const dot = `<span class="post__dot"></span>`;
        const date = `<div class="post__date">${post.date}</div>`;
        const geoStr = this.getGeoStringForPost(post.geo);
        const geo = `<div class="post__geo">${geoStr} <span class="post__eye">👁</span></div>`;
        let body = '';

        if (post.type === 'text') {
            body = `<div class="post__text">${post.text}</div>`;
        } else if (post.type === 'audio') {
            const id = `a-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
            body = `
        <div class="post__media post__media--audio">
          <button class="play-btn" data-audio-id="${id}" aria-label="Play"></button>
          <input type="range" class="slider" min="0" max="100" value="0" data-audio-id="${id}" />
          <audio src="${post.src}" data-audio-id="${id}" preload="metadata"></audio>
        </div>
      `;
        } else if (post.type === 'video') {
            const id = `v-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
            body = `
        <div class="post__media post__media--video">
          <div class="video-box">
            <video src="${post.src}" data-video-id="${id}" preload="metadata"></video>
            <button class="play-btn play-btn--center" data-video-id="${id}" aria-label="Play"></button>
          </div>
          <input type="range" class="slider" min="0" max="100" value="0" data-video-id="${id}" />
        </div>
      `;
        }
        card.innerHTML = `${dot}<div class="post__card">${date}${body}${geo}</div>`;
        return card;
    }

    bindEvents() {
        this.container.addEventListener('click', (e) => {
            const btn = e.target.closest('.play-btn');
            if (!btn) return;
            if (btn.dataset.audioId) this.toggleAudio(btn.dataset.audioId, btn);
            if (btn.dataset.videoId) this.toggleVideo(btn.dataset.videoId, btn);
        });

        this.container.addEventListener('input', (e) => {
            if (!e.target.classList.contains('slider')) return;
            if (e.target.dataset.audioId) this.seekAudio(e.target.dataset.audioId, e.target.value);
            if (e.target.dataset.videoId) this.seekVideo(e.target.dataset.videoId, e.target.value);
        });

        this.messageInput.addEventListener('input', () => this.toggleSendBtn());
        this.messageInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.sendMessage();
        });

        this.sendBtn.addEventListener('click', () => this.sendMessage());
        this.voiceBtn.addEventListener('click', () => this.toggleRecording());

        this.container.querySelector('#geo-modal-save').addEventListener('click', () => this.handleGeoModalSave());
        this.container.querySelector('#geo-modal-cancel').addEventListener('click', () => this.handleGeoModalCancel());
    }

    toggleAudio(id, btn) {
        const audio = this.container.querySelector(`audio[data-audio-id="${id}"]`);
        if (!audio) return;
        if (audio.paused) {
            audio.play();
            btn.classList.add('playing');
        } else {
            audio.pause();
            btn.classList.remove('playing');
        }
        audio.ontimeupdate = () => {
            const slider = this.container.querySelector(`.slider[data-audio-id="${id}"]`);
            if (slider && audio.duration) slider.value = (audio.currentTime / audio.duration) * 100;
        };
        audio.onended = () => btn.classList.remove('playing');
    }

    seekAudio(id, value) {
        const audio = this.container.querySelector(`audio[data-audio-id="${id}"]`);
        if (audio && audio.duration) audio.currentTime = (value / 100) * audio.duration;
    }

    toggleVideo(id, btn) {
        const video = this.container.querySelector(`video[data-video-id="${id}"]`);
        if (!video) return;
        if (video.paused) {
            video.play();
            btn.classList.add('playing');
            btn.style.opacity = '0';
        } else {
            video.pause();
            btn.classList.remove('playing');
            btn.style.opacity = '1';
        }
        video.ontimeupdate = () => {
            const slider = this.container.querySelector(`.slider[data-video-id="${id}"]`);
            if (slider && video.duration) slider.value = (video.currentTime / video.duration) * 100;
        };
        video.onended = () => {
            btn.classList.remove('playing');
            btn.style.opacity = '1';
        };
    }

    seekVideo(id, value) {
        const video = this.container.querySelector(`video[data-video-id="${id}"]`);
        if (video && video.duration) video.currentTime = (value / 100) * video.duration;
    }

    async toggleRecording() {
        if (this.isRecording) {
            return;
        } else {
            await this.startRecordingFlow();
        }
    }

    async startRecordingFlow() {
        const geo = await this.getCoordinatesForPost();
        this.capturedGeo = geo;

        try {
            this.audioStream = await navigator.mediaDevices.getUserMedia({ audio: true });
            this.mediaRecorder = new MediaRecorder(this.audioStream);
            this.audioChunks = [];

            this.mediaRecorder.ondataavailable = (e) => {
                if (e.data.size > 0) this.audioChunks.push(e.data);
            };

            this.mediaRecorder.onstop = () => {
                if (this.audioStream) {
                    this.audioStream.getTracks().forEach(t => t.stop());
                    this.audioStream = null;
                }
            };

            this.mediaRecorder.start();
            this.isRecording = true;
            this.recordingStartTime = Date.now();
            this.updateRecordingUI(true);

            this.recordingTimerInterval = setInterval(() => {
                this.updateTimer();
            }, 1000);

        } catch (err) {
            console.error('Без доступа к микрофону:', err);
            alert('Не удалось получить доступ к микрофону.');
            this.capturedGeo = null;
        }
    }

    stopRecordingAndSave() {
        if (!this.isRecording || !this.mediaRecorder) return;

        this.mediaRecorder.stop();
        this.isRecording = false;
        clearInterval(this.recordingTimerInterval);
        this.updateRecordingUI(false);

        setTimeout(() => {
            const blob = new Blob(this.audioChunks, { type: 'audio/webm' });
            const url = URL.createObjectURL(blob);
            this.addAudioPost(url, this.capturedGeo);

            this.audioChunks = [];
            this.capturedGeo = null;
        }, 100);
    }

    cancelRecording() {
        if (!this.isRecording || !this.mediaRecorder) return;

        this.mediaRecorder.stop();
        this.isRecording = false;
        clearInterval(this.recordingTimerInterval);
        this.updateRecordingUI(false);

        this.audioChunks = [];
        this.capturedGeo = null;
    }

    updateRecordingUI(isRecording) {
        if (isRecording) {
            this.voiceBtn.classList.add('hidden');

            let controls = this.container.querySelector('.recording-controls');
            if (!controls) {
                controls = document.createElement('div');
                controls.className = 'recording-controls';
                controls.innerHTML = `
          <span class="timer">00:00</span>
          <button class="composer__btn btn-ok" type="button" aria-label="Сохранить">✔️</button>
          <button class="composer__btn btn-cancel" type="button" aria-label="Отменить">❌</button>
        `;

                controls.querySelector('.btn-ok').addEventListener('click', () => this.stopRecordingAndSave());
                controls.querySelector('.btn-cancel').addEventListener('click', () => this.cancelRecording());

                this.voiceBtn.parentNode.insertBefore(controls, this.voiceBtn.nextSibling);
            }
            controls.classList.remove('hidden');
        } else {
            this.voiceBtn.classList.remove('hidden');
            const controls = this.container.querySelector('.recording-controls');
            if (controls) controls.classList.add('hidden');
        }
    }

    updateTimer() {
        const elapsed = Math.floor((Date.now() - this.recordingStartTime) / 1000);
        const minutes = Math.floor(elapsed / 60).toString().padStart(2, '0');
        const seconds = (elapsed % 60).toString().padStart(2, '0');
        const timerEl = this.container.querySelector('.recording-controls .timer');
        if (timerEl) {
            timerEl.textContent = `${minutes}:${seconds}`;
        }
    }

    addAudioPost(src, geo) {
        const newPost = {
            type: 'audio',
            src,
            geo,
            date: new Date().toLocaleString('ru-RU', {
                day: '2-digit', month: '2-digit', year: '2-digit',
                hour: '2-digit', minute: '2-digit',
            }),
        };
        this.posts.push(newPost);
        this.feed.appendChild(this.createPostCard(newPost));
    }

    toggleSendBtn() {
        const text = this.messageInput.value.trim();
        this.sendBtn.classList.toggle('hidden', text.length === 0);
    }

    async sendMessage() {
        const text = this.messageInput.value.trim();
        if (!text) return;

        this.messageInput.disabled = true;
        this.sendBtn.disabled = true;

        const geo = await this.getCoordinatesForPost();

        this.messageInput.disabled = false;
        this.sendBtn.disabled = false;
        this.messageInput.focus();

        const newPost = {
            type: 'text',
            text,
            geo,
            date: new Date().toLocaleString('ru-RU', {
                day: '2-digit', month: '2-digit', year: '2-digit',
                hour: '2-digit', minute: '2-digit',
            }),
        };
        this.posts.push(newPost);
        this.feed.appendChild(this.createPostCard(newPost));
        this.messageInput.value = '';
        this.toggleSendBtn();
    }
}
