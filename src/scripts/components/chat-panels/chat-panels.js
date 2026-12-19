import Util from '@services/util.js';
import ChatPanel from './chat-panel.js';
import './chat-panels.scss';

/** @constant {number} DELAY_BETWEEN_CHAT_PANELS_MS Delay between showing chat panels. */
const DELAY_BETWEEN_CHAT_PANELS_MS = 500;

export default class ChatPanels {

  /**
   * @class
   * @param {object} [params] Parameters for the chat panels.
   * @param {object} [callbacks] Callbacks for events.
   */
  constructor(params = {}, callbacks = {}) {
    this.params = params;
    this.callbacks = Util.extend({
      onEnded: () => {},
    }, callbacks);

    this.lastChatPanelIndex = -1;
    this.isAutoplaying = false;
    this.wasAutoPaused = false;
    this.tabIsVisible = document.visibilityState === 'visible';
    this.isWithinViewPort = false;
    this.abortController = new AbortController();

    this.instantiateChatPanels();

    this.dom = this.buildDOM();

    if (!this.params.behavior.hasNoAutoPause) {
      this.setupVisibilityObserver();
    }
  }

  /**
   * Auto-pause chat when it is no longer visible and resume it when it becomes visible again.
   */
  setupVisibilityObserver() {
    if (window.H5PEditor) {
      return; // Should not autoplay in editor
    }

    this.visibilityObserver = new IntersectionObserver((entries) => {
      this.isWithinViewPort = entries[0].isIntersecting;
      this.updateAutoPause();
    }, {
      threshold: [0, 1],
    });
    this.visibilityObserver.observe(this.dom);

    this.handleVisibilityChange = () => {
      this.tabIsVisible = document.visibilityState === 'visible';
      this.updateAutoPause();
    };
    document.addEventListener('visibilitychange', this.handleVisibilityChange);
  }

  /**
   * Auto-pause the chat when it is no longer visible and resume it when it becomes visible again.
   */
  updateAutoPause() {
    const isVisible = this.tabIsVisible && this.isWithinViewPort;

    if (isVisible) {
      if (this.wasAutoPaused) {
        this.wasAutoPaused = false;
        this.isAutoplaying = true;
        this.showChatPanel(this.lastChatPanelIndex + 1, 0);
      }
    }
    else if (this.isAutoplaying) {
      this.wasAutoPaused = true;
      this.stop();
    }
  }

  /**
   * Instantiate chat panels based on the messages provided in params.
   */
  instantiateChatPanels() {
    this.dummyMessage = document.createElement('li');
    this.dummyMessage.classList.add('h5p-chat-simulator-chat-panel-dummy');
    this.dummyMessage.innerText = this.params.dictionary.get('l10n.noChatMessages');

    this.chatPanels = this.params.messages.map((message, index) => this.buildChatPanel(message, index));
  }

  /**
   * Build a chat panel.
   * @param {object} message Message object.
   * @param {number} index Index of the message.
   * @returns {ChatPanel} The chat panel instance.
   */
  buildChatPanel(message, index) {
    return new ChatPanel(
      {
        message: message,
        dictionary: this.params.dictionary,
        globals: this.params.globals,
      },
      {
        onShowingProcessDone: () => {
          this.handleChatPanelShowingProcessDone(index);
        },
      },
    );
  }

  /**
   * Handle the completion of the chat panel showing process.
   * @param {number} index Index of the chat panel that finished showing.
   */
  handleChatPanelShowingProcessDone(index) {
    this.scrollToBottom();

    const nextIndex = index + 1;
    if (nextIndex >= this.chatPanels.length) {
      this.isAutoplaying = false;
      this.callbacks.onEnded();
    }

    if (!this.isAutoplaying) {
      return;
    }

    this.showChatPanel(nextIndex);
  }

  /**
   * Scroll to the bottom of the chat panels container.
   */
  scrollToBottom() {
    this.scrollToBottomRaf = window.requestAnimationFrame(() => {
      this.dom.scrollTop = this.dom.scrollHeight;
    });
  }

  /**
   * Show a chat panel with a delay.
   * @param {number} index Index of the chat panel to show.
   * @param {number} [delay] Delay before showing the chat panel, defaults to DELAY_BETWEEN_CHAT_PANELS_MS.
   */
  showChatPanel(index, delay = DELAY_BETWEEN_CHAT_PANELS_MS) {
    if (index < 0 || index >= this.chatPanels.length) {
      return;
    }

    this.dummyMessage.classList.toggle('display-none', true);
    window.clearTimeout(this.showChatPanelTimeout);
    this.showChatPanelTimeout = window.setTimeout(() => {
      this.lastChatPanelIndex = index;
      this.chatPanels[index].showWithAnimation();
      this.scrollToBottom();
    }, delay);
  }

  /**
   * Build the DOM for the chat panels container.
   * @returns {HTMLElement} The DOM element for the chat panels.
   */
  buildDOM() {
    const dom = document.createElement('ul');
    dom.classList.add('h5p-chat-simulator-chat-panels');

    if (this.params.behavior.maxHeight) {
      dom.style.setProperty('--max-height', `${this.params.behavior.maxHeight}px`);
      dom.classList.add('could-have-scrollbar');
    }

    if (this.params.behavior.fixedHeight) {
      dom.style.setProperty('--fixed-height', `${this.params.behavior.fixedHeight}px`);
      dom.classList.add('could-have-scrollbar');
    }

    dom.append(this.dummyMessage);

    this.chatPanels.forEach((chatPanel) => {
      dom.append(chatPanel.getDOM());
    });

    return dom;
  }

  /**
   * Start the chat simulator by showing the first chat panel once in viewport.
   */
  start() {
    Util.callOnceVisible(this.dom, () => {
      this.isAutoplaying = true;
      this.showChatPanel(this.lastChatPanelIndex + 1, 0);
    }, { signal: this.abortController.signal });
  }

  /**
   * Step to the next chat panel.
   */
  step() {
    this.completeCurrentChatPanel();
    this.showChatPanel(this.lastChatPanelIndex + 1, 0);
  }

  /**
   * Start autoplaying chat panels.
   */
  stop() {
    this.isAutoplaying = false;
    window.clearTimeout(this.showChatPanelTimeout);
    this.completeCurrentChatPanel();
  }

  /**
   * Toggle autoplaying chat panels.
   */
  toggleAutoplay() {
    this.wasAutoPaused = false;

    if (this.isAutoplaying) {
      this.stop();
    }
    else {
      this.start(this.lastChatPanelIndex, 0);
    }
  }

  /**
   * Complete the current chat panel.
   */
  completeCurrentChatPanel() {
    this.chatPanels[this.lastChatPanelIndex]?.complete();
  }

  getDOM() {
    return this.dom;
  }

  /**
   * Reset the chat panels.
   */
  reset() {
    window.clearTimeout(this.showChatPanelTimeout);
    this.lastChatPanelIndex = -1;

    this.stop();

    this.chatPanels.forEach((chatPanel) => {
      chatPanel.reset();
    });

    this.dummyMessage.classList.toggle('display-none', false);
  }

  /**
   * Destroy the chat panels and clean up pending work.
   */
  destroy() {
    this.abortController.abort();
    this.visibilityObserver?.unobserve(this.dom);
    this.visibilityObserver?.disconnect();
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    window.clearTimeout(this.showChatPanelTimeout);
    window.cancelAnimationFrame(this.scrollToBottomRaf);
    this.isAutoplaying = false;

    this.chatPanels.forEach((chatPanel) => {
      chatPanel.destroy();
    });
  }
}
