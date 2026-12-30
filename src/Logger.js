/** Console logger, modelled on the C# ILogger<T>: a category plus one method per level. */
export class Logger {
  #category;

  /** @param {string} category usually the name of the class doing the logging */
  constructor(category) {
    this.#category = category;
  }

  /**
   * Like ILogger.LogInformation.
   * @param {string} message
   * @param {...any} args extra values to print after the message
   */
  info(message, ...args) {
    console.info(this.#format('info', message), ...args);
  }

  /**
   * Like ILogger.LogError. Pass the caught error last to print its stack trace.
   * @param {string} message
   * @param {...any} args extra values to print after the message
   */
  error(message, ...args) {
    console.error(this.#format('error', message), ...args);
  }

  #format(level, message) {
    return `${new Date().toISOString()} ${level}: ${this.#category} - ${message}`;
  }
}
