import {makeProject} from '@revideo/core';
import scene from './scenes/caching';

export default makeProject({scenes: [scene], settings: {shared: {size: {x: 1920, y: 1080}}}});
