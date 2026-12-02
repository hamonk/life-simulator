# Character pipeline notes (work in progress)

- Blender 4.2.3 at ~/tools/blender-4.2.3-linux-x64, MPFB extension installed (user_default), asset packs unzipped into
  ~/.config/blender/4.2/extensions/.user/user_default/mpfb/data (system assets + hair01-03, shirts01-03, pants01-02, shoes01-02,
  skirts01, dress01, skins01-03, eyebrows01, eyelashes01). hair02/03, shirts02/03, pants02, shoes02 are CC-BY (credit in README).
- `gen_char.py spec.json out.glb` builds a character (rig game_engine, GAMEENGINE skin), bakes shape keys + masks, exports GLB.
- Optimize: `npx gltf-transform optimize in.glb out.glb --texture-compress webp --texture-size 512 --compress meshopt` (~0.6 MB).
  three.js needs `GLTFLoader().setMeshoptDecoder(MeshoptDecoder)`.
- three.js material fixes: all materials opaque (skin was alpha-blended so hair/eyes/tongue showed through);
  hair/eyebrows/eyelashes alphaTest ~0.55; eye mesh (`high-poly`) transparent with renderOrder 2.
- Bones (game_engine): pelvis, spine_01..03, neck_01, head, clavicle_l/r, upperarm_l/r, lowerarm_l/r, hand_l/r, thigh_l/r, calf_l/r, foot_l/r.
