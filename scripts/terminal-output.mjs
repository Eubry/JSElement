const reset = "\x1b[0m";

/**
 * @param {NodeJS.WriteStream} stream
 * @returns {boolean}
 */
export function supportsColor(stream) {
	if (Object.hasOwn(process.env, "NO_COLOR")) return false;
	if (process.env.FORCE_COLOR && process.env.FORCE_COLOR !== "0") return true;
	return !process.env.CI &&
		process.env.TERM !== "dumb" &&
		Boolean(stream.isTTY);
}

/**
 * @param {string} message
 * @param {NodeJS.WriteStream} [stream]
 */
export function errorText(message, stream = process.stderr) {
	return colorize(message, "\x1b[1;31m", stream);
}

/**
 * @param {string} message
 * @param {NodeJS.WriteStream} [stream]
 */
export function warningText(message, stream = process.stderr) {
	return colorize(message, "\x1b[1;33m", stream);
}

/**
 * @param {string} message
 * @param {NodeJS.WriteStream} [stream]
 */
export function debugText(message, stream = process.stderr) {
	return colorize(message, "\x1b[1;34m", stream);
}

/**
 * @param {string} message
 * @param {NodeJS.WriteStream} [stream]
 */
export function noteText(message, stream = process.stderr) {
	return colorize(message, "\x1b[1;90m", stream);
}

/**
 * @param {string | number} message
 * @param {NodeJS.WriteStream} [stream]
 */
export function countText(message, stream = process.stdout) {
	return colorize(String(message), "\x1b[1;94m", stream);
}

/**
 * @param {string} message
 * @param {NodeJS.WriteStream} [stream]
 */
export function successText(message, stream = process.stdout) {
	return colorize(message, "\x1b[1;32m", stream);
}

/**
 * @param {string} message
 * @param {NodeJS.WriteStream} [stream]
 */
export function infoText(message, stream = process.stdout) {
	return colorize(message, "\x1b[1;36m", stream);
}

/**
 * @param {string} message
 * @param {string} ansiCode
 * @param {NodeJS.WriteStream} stream
 */
function colorize(message, ansiCode, stream) {
	return supportsColor(stream) ? `${ansiCode}${message}${reset}` : message;
}
