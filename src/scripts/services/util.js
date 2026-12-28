/** Class for utility functions */
export default class Util {
  /**
   * Extend an array just like JQuery's extend.
   * @returns {object} Merged objects.
   */
  static extend() {
    for (let i = 1; i < arguments.length; i++) {
      for (let key in arguments[i]) {
        if (Object.prototype.hasOwnProperty.call(arguments[i], key)) {
          if (
            typeof arguments[0][key] === 'object' &&
            typeof arguments[i][key] === 'object'
          ) {
            this.extend(arguments[0][key], arguments[i][key]);
          }
          else {
            arguments[0][key] = arguments[i][key];
          }
        }
      }
    }
    return arguments[0];
  }

  /**
   * Call callback function once dom element gets visible in viewport.
   * @async
   * @param {HTMLElement} dom DOM element to wait for.
   * @param {function} callback Function to call once DOM element is visible.
   * @param {object} [options] IntersectionObserver options.
   * @param {AbortSignal} [options.signal] Signal to cancel the observation, e.g. on destroy.
   * @returns {IntersectionObserver} Promise for IntersectionObserver.
   */
  static async callOnceVisible(dom, callback, options = {}) {
    if (typeof dom !== 'object' || typeof callback !== 'function') {
      return; // Invalid arguments
    }

    options.threshold = options.threshold || 0;
    const signal = options.signal;

    return await new Promise((resolve) => {
      // iOS is behind ... Again ...
      const idleCallback = window.requestIdleCallback ?? window.requestAnimationFrame;

      idleCallback(() => {
        if (signal?.aborted) {
          resolve(null);
          return;
        }

        const stop = (dom) => {
          observer.unobserve(dom);
          observer.disconnect();
        };

        // Get started once visible and ready
        const observer = new IntersectionObserver((entries) => {
          if (entries[0].isIntersecting) {
            stop(dom);
            callback();
          }
        }, {
          ...(options.root && { root: options.root }),
          threshold: options.threshold,
        });
        observer.observe(dom);

        if (signal) {
          signal.addEventListener('abort', () => {
            stop(dom);
          }, { once: true });
        }

        resolve(observer);
      });
    });
  }

  /**
   * Decode HTML entities and strip HTML tags until none are left, so the result is safe as text and as HTML.
   * @param {string} input Text, may contain HTML and HTML entities.
   * @returns {string} Plain text.
   */
  static toPlainText(input) {
    if (typeof input !== 'string') {
      return '';
    }

    // Template content is inert, so no scripts or event handlers will run while parsing
    const template = document.createElement('template');

    let text = input;
    let previousText;
    do {
      previousText = text;
      template.innerHTML = previousText;
      text = template.content.textContent;
    } while (text !== previousText);

    return text;
  }
}
