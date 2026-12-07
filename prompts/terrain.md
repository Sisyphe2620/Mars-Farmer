# 地形素材 A01–A05
每次上传最初的参考图，先使用母版，再附对应任务。原始生成图需校准后方可入正式资产库。

## ART-STYLE-001
Use the attached original Mars colony image as the strict visual reference for an indie mobile game called "I'm a Farmer on Mars".
Authentic retro 16-bit pixel art, classic 1990s simulation game aesthetics, fixed top-down three-quarter view, muted earthy colors, chunky readable pixel clusters, simple geometric forms, dark brown pixel outlines, limited color palette, two to three shading tones, consistent upper-left lighting.
Quiet, cozy, nostalgic and relaxing atmosphere. Prioritize simplicity, readability and visual consistency over decorative detail.
No modern glossy mobile game aesthetics, no realistic textures, no 3D rendering, no smooth gradients, no anti-aliasing, no excessive highlights, no dramatic lighting, no excessive surface details, no text, no logo.
All assets must look like they belong to the exact same retro pixel art game as the attached reference.

## A01 — terrain_mars_ground.png
Create a seamless Mars ground texture tile. Large flat areas of muted rusty red soil, base #A83E28, very few low-contrast speckles. Seamlessly tileable on all four edges. No boundaries, rocks, craters, roads, plants, outlines, shadows or perspective. Flat top-down, square, target logical 16x16, nearest-neighbor enlarged.
## A02 — terrain_mars_paths.png
Create a modular dirt path tileset, 4x4 grid of 16 equal square tiles: horizontal, vertical, four outer corners, four inner corners, four T-junctions, crossroad, solid fill. Path #CF7943, ground #A83E28. Stepped edges, identical connecting width and alignment, no thick outlines, objects, shadows, gaps or text. Target logical tile 16x16.
## A03 — terrain_mars_rocks.png
Create 12 isolated Martian red rock formations in 4 columns by 3 rows: tiny rocks, medium irregular rocks, larger clusters. Rusty red/dark reddish brown, chunky clusters, simple angular silhouettes, dark brown one-pixel outlines, 2–3 shades. Fixed 3/4 view, upper-left light. Generous spacing, no ground patches or cast shadows. Pure magenta #FF00FF background.
## A04 — terrain_mars_details.png
Create 12 isolated terrain decorations, 4x3 grid: four impact craters, four irregular cracks, four pebble groups/surface markings. Match simple dark red elliptical craters of original. Muted red/brown, very limited detail, fixed 3/4 view. No black outlines around markings; blend with #A83E28. Generous spacing, pure magenta #FF00FF background.
## A05 — background_mars_horizon.png
Create a wide panoramic 4:1 background strip matching original horizon. Dark burgundy space, few tiny stars, small distant blue-green Earth, two low Martian mountain silhouettes in dark rusty red. Quiet, minimal, large flat areas. No buildings, characters, foreground rocks, text, UI or gradients. Separate Earth and mountains visually for future parallax.

## 实现决定
A01、A02 已改为程序生成，以上两项 Prompt 仅用于视觉参考，不再要求重新生成。A04 采用修改版 V2。