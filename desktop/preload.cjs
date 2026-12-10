/**
 * Hands the renderer the API URL it was started with, without giving the page
 * any access to Node.
 */
const { contextBridge } = require('electron');

const prefix = '--makhzan-api-url=';
const argument = process.argv.find((value) => value.startsWith(prefix));
const apiUrl = argument ? argument.slice(prefix.length) : '';

contextBridge.exposeInMainWorld('makhzan', {
  apiUrl,
  desktop: true,
});
