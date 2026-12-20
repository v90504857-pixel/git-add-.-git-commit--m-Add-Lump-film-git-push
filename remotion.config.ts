import { Config } from '@remotion/cli/config';

// ANGLE uses the real GPU through Direct3D, which is far faster for WebGL than software rendering.
Config.setChromiumOpenGlRenderer(process.env.REMOTION_GL === 'swangle' ? 'swangle' : 'angle');
Config.setVideoImageFormat('jpeg');
Config.setJpegQuality(92);
Config.setConcurrency(Number(process.env.CONCURRENCY || 2));
Config.setDelayRenderTimeoutInMilliseconds(120000);
