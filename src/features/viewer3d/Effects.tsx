import { EffectComposer, N8AO, SMAA, ToneMapping } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';

/**
 * Post effects for the high tier only (discrete GPU): ambient occlusion darkens the
 * contacts between teeth and the gum line, which is most of what makes the model read
 * as an object rather than a plastic toy. Loaded lazily — weaker machines never fetch it.
 * The composer turns the renderer's tone mapping off, so ToneMapping runs last here.
 */
export default function Effects() {
  return (
    <EffectComposer multisampling={0} enableNormalPass={false}>
      <N8AO halfRes aoRadius={5} distanceFalloff={1.2} intensity={2.2} aoSamples={12} denoiseSamples={6} color="#120a08" />
      <SMAA />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
    </EffectComposer>
  );
}
