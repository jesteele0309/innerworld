import {embedFolio} from './folio-tsne.js';
self.onmessage = ({data}) => self.postMessage(embedFolio(data));
