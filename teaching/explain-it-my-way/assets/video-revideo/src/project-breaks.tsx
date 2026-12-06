import {makeProject} from '@revideo/core';
import breaks from './scenes/breaks';

export default makeProject({scenes: [breaks], settings: {shared: {size: {x: 1920, y: 1080}}}});
