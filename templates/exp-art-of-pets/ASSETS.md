# Assets

Everything here comes from Art of Pets Grooming School's own website, https://www.artofpets.com.sg, copied for this private concept demo with the boss's explicit permission (warm-reach build brief, 2026-12-09). Nothing was AI-generated.

Originals were downloaded from the Wix media server (`static.wixstatic.com`, full-size original, no transforms) into a scratch folder outside the repo, checked with `file` (all JPEG or PNG), then resized with Pillow 12.3 (Lanczos) to WebP. EXIF orientation applied; crops are noted in the table.

## Upscaling

Only two photos were smaller than the size they are shown at. Both were enlarged with Pillow Lanczos and a light unsharp mask (no AI, no cloud service):

- `door-salon` (the Pomeranian on the home page): 640 px original, 1.56x. Shown at up to about 330 CSS px, so it holds at 2x density but is at its limit on large retina screens.
- `grad-jimmy` (graduates gallery): 206 x 374 px original, 1.94x. Still soft, so it is shown small (about 200 CSS px).

The graduate photos (526 to 960 px wide) and the student-grooming style photos (640 px) are old and soft at the source. They are used as small gallery tiles only.

## Images

| File | Original size | Source URL | Found on | Notes |
|---|---|---|---|---|
| `img/logo-{900}.webp` | 1772x295 | [3f8b42_1620c92e062347fdbb6727147cdb86ed~mv2.png](https://static.wixstatic.com/media/3f8b42_1620c92e062347fdbb6727147cdb86ed~mv2.png) | artofpets.com.sg/ |  |
| `img/skc-kkf-{315}.webp` | 315x162 | [3f8b42_06265a86008d4fe089cbb3cdf243795f.png](https://static.wixstatic.com/media/3f8b42_06265a86008d4fe089cbb3cdf243795f.png) | artofpets.com.sg/ |  |
| `img/hero-champions-{960,1600,2400}.webp` | 3000x2000 | [929849_b815887cd4f74c4fbfa747c63116d7de~mv2.jpg](https://static.wixstatic.com/media/929849_b815887cd4f74c4fbfa747c63116d7de~mv2.jpg) | artofpets.com.sg/ |  |
| `img/litter-show-team-{960,1600}.webp` | 3000x2000 | [929849_7658a4093be24be2a4f7305e697496c2~mv2.jpg](https://static.wixstatic.com/media/929849_7658a4093be24be2a4f7305e697496c2~mv2.jpg) | artofpets.com.sg/ |  |
| `img/news-champions-{800,1400}.webp` | 3000x2400 | [929849_910ea644185f4267b3ca3cd2954c776f~mv2.jpg](https://static.wixstatic.com/media/929849_910ea644185f4267b3ca3cd2954c776f~mv2.jpg) | artofpets.com.sg/ |  |
| `img/news-fci-2024-{800,1400}.webp` | 1501x1126 | [929849_8e063fbee31e40a48573fb04695789d9~mv2.jpeg](https://static.wixstatic.com/media/929849_8e063fbee31e40a48573fb04695789d9~mv2.jpeg) | artofpets.com.sg/ |  |
| `img/show-gait-{800,1400}.webp` | 2400x1677 | [929849_912fb2a890cb42c594d0fc88d14ff7e9~mv2.png](https://static.wixstatic.com/media/929849_912fb2a890cb42c594d0fc88d14ff7e9~mv2.png) | artofpets.com.sg/ |  |
| `img/door-puppies-{600,1000}.webp` | 3414x5120 | [929849_46ebb10b323a49298a2523dc82feeb75~mv2.jpeg](https://static.wixstatic.com/media/929849_46ebb10b323a49298a2523dc82feeb75~mv2.jpeg) | artofpets.com.sg/ | cropped |
| `img/door-courses-{600,1000}.webp` | 4032x3024 | [3f8b42_16579127b7024b4981a353072985c69b~mv2.jpg](https://static.wixstatic.com/media/3f8b42_16579127b7024b4981a353072985c69b~mv2.jpg) | artofpets.com.sg/ |  |
| `img/door-salon-{600,1000}.webp` | 640x640 | [3f8b42_24046cdba5184e089af27cef6582a123~mv2.jpg](https://static.wixstatic.com/media/3f8b42_24046cdba5184e089af27cef6582a123~mv2.jpg) | artofpets.com.sg/ | upscaled 1.56x Lanczos |
| `img/door-shop-{600,1000}.webp` | 3935x3018 | [3f8b42_c97ada64bf7646acad0e49b46778ced0~mv2.jpg](https://static.wixstatic.com/media/3f8b42_c97ada64bf7646acad0e49b46778ced0~mv2.jpg) | artofpets.com.sg/professional-pet-grooming-course |  |
| `img/park-sang-hun-{600,1100}.webp` | 3726x5294 | [3f8b42_f27a64653c00411b976614ec39c5d0a5~mv2.jpg](https://static.wixstatic.com/media/3f8b42_f27a64653c00411b976614ec39c5d0a5~mv2.jpg) | artofpets.com.sg/ |  |
| `img/school-exam-{960,1600,2400}.webp` | 5898x3235 | [3f8b42_4e419d308438435bba13b1024cf868c7~mv2.jpg](https://static.wixstatic.com/media/3f8b42_4e419d308438435bba13b1024cf868c7~mv2.jpg) | artofpets.com.sg/professional-pet-grooming-course |  |
| `img/school-classroom-{800,1400}.webp` | 6000x4000 | [3f8b42_d5f4f17f0e61481f8f0f56c828d66d81~mv2.jpg](https://static.wixstatic.com/media/3f8b42_d5f4f17f0e61481f8f0f56c828d66d81~mv2.jpg) | artofpets.com.sg/professional-pet-grooming-course |  |
| `img/school-grooming-room-{800,1400}.webp` | 3708x3021 | [3f8b42_63f160cc43e348719e17a30f863a1ab4~mv2.png](https://static.wixstatic.com/media/3f8b42_63f160cc43e348719e17a30f863a1ab4~mv2.png) | artofpets.com.sg/professional-pet-grooming-course |  |
| `img/school-skc-kkf-win-{800,1300}.webp` | 1300x867 | [3f8b42_6fe2451e6a6d4379a118a8a33ec75548~mv2.jpg](https://static.wixstatic.com/media/3f8b42_6fe2451e6a6d4379a118a8a33ec75548~mv2.jpg) | artofpets.com.sg/ |  |
| `img/owner-course-{800,1400}.webp` | 3000x1805 | [3f8b42_858158884ed648e1923358367f9a096a~mv2.jpg](https://static.wixstatic.com/media/3f8b42_858158884ed648e1923358367f9a096a~mv2.jpg) | artofpets.com.sg/pet-owner-course | cropped |
| `img/kimberly-tan-{600,1000}.webp` | 1877x3000 | [3f8b42_0a6f6363077f43619a52e7a157337798~mv2.jpg](https://static.wixstatic.com/media/3f8b42_0a6f6363077f43619a52e7a157337798~mv2.jpg) | artofpets.com.sg/instructors |  |
| `img/park-judging-{640}.webp` | 960x640 | [3f8b42_369dc7cb26ef4439b893eb1617143e88~mv2.jpg](https://static.wixstatic.com/media/3f8b42_369dc7cb26ef4439b893eb1617143e88~mv2.jpg) | artofpets.com.sg/instructors |  |
| `img/park-stage-{640}.webp` | 720x720 | [3f8b42_d535e28335bb4fc6b573c3e1aa7fa314~mv2.jpg](https://static.wixstatic.com/media/3f8b42_d535e28335bb4fc6b573c3e1aa7fa314~mv2.jpg) | artofpets.com.sg/instructors |  |
| `img/park-demo-schnauzer-{640}.webp` | 960x720 | [3f8b42_48185bcaf03545d8b33913a1d5c42b57~mv2.jpg](https://static.wixstatic.com/media/3f8b42_48185bcaf03545d8b33913a1d5c42b57~mv2.jpg) | artofpets.com.sg/instructors |  |
| `img/park-artero-{640}.webp` | 960x917 | [3f8b42_236f5afd405c4b83b76071a236627f1e~mv2.jpg](https://static.wixstatic.com/media/3f8b42_236f5afd405c4b83b76071a236627f1e~mv2.jpg) | artofpets.com.sg/instructors |  |
| `img/park-dogshow-group-{640,1200}.webp` | 2048x1365 | [3f8b42_da0af3fe2a1f4e8a9daeb6705a1b939b~mv2_d_2048_1365_s_2.jpg](https://static.wixstatic.com/media/3f8b42_da0af3fe2a1f4e8a9daeb6705a1b939b~mv2_d_2048_1365_s_2.jpg) | artofpets.com.sg/instructors |  |
| `img/park-scissoring-{640}.webp` | 960x720 | [3f8b42_f2f0beb5f75d4ee28b92becacb788c08~mv2.jpg](https://static.wixstatic.com/media/3f8b42_f2f0beb5f75d4ee28b92becacb788c08~mv2.jpg) | artofpets.com.sg/instructors |  |
| `img/students-podium-{800,1400}.webp` | 3000x2000 | [3f8b42_a8d5aaf7047e47019a75306023a839a0~mv2_d_3000_2000_s_2.jpg](https://static.wixstatic.com/media/3f8b42_a8d5aaf7047e47019a75306023a839a0~mv2_d_3000_2000_s_2.jpg) | artofpets.com.sg/instructors |  |
| `img/students-trophies-{640}.webp` | 960x639 | [3f8b42_49c9cff7cc374a5a9093b3588789f757~mv2.jpg](https://static.wixstatic.com/media/3f8b42_49c9cff7cc374a5a9093b3588789f757~mv2.jpg) | artofpets.com.sg/instructors |  |
| `img/park-students-{640}.webp` | 800x800 | [3f8b42_3b613738900740018ef10d6ca56aa1ff~mv2.jpg](https://static.wixstatic.com/media/3f8b42_3b613738900740018ef10d6ca56aa1ff~mv2.jpg) | artofpets.com.sg/instructors |  |
| `img/park-certificate-{800,1400}.webp` | 3000x1662 | [3f8b42_0c1817a14a6345a6bf2426a095bb589d~mv2.jpg](https://static.wixstatic.com/media/3f8b42_0c1817a14a6345a6bf2426a095bb589d~mv2.jpg) | artofpets.com.sg/instructors |  |
| `img/choi-deok-hwang-{500,900}.webp` | 999x1498 | [3f8b42_4190a3d1226840689c2c808465132d05~mv2.jpg](https://static.wixstatic.com/media/3f8b42_4190a3d1226840689c2c808465132d05~mv2.jpg) | artofpets.com.sg/affiliated-school |  |
| `img/seminar-poster-{500,900}.webp` | 2941x4160 | [3f8b42_e22fcafb4599448fa79c52b550bccb14~mv2.jpeg](https://static.wixstatic.com/media/3f8b42_e22fcafb4599448fa79c52b550bccb14~mv2.jpeg) | artofpets.com.sg/seminar |  |
| `img/grad-keith-{400}.webp` | 526x384 | [3f8b42_efc8e67b98e34be687b45d33ae3ba0af~mv2.jpg](https://static.wixstatic.com/media/3f8b42_efc8e67b98e34be687b45d33ae3ba0af~mv2.jpg) | artofpets.com.sg/graduates |  |
| `img/grad-michelle-florence-{480}.webp` | 960x540 | [3f8b42_3f6c59dda16442c5a55685f214ce983c~mv2.jpg](https://static.wixstatic.com/media/3f8b42_3f6c59dda16442c5a55685f214ce983c~mv2.jpg) | artofpets.com.sg/graduates |  |
| `img/grad-jimmy-{400}.webp` | 206x374 | [3f8b42_ca4c168c5f6e4d02a4fdbdd66451f841~mv2.jpg](https://static.wixstatic.com/media/3f8b42_ca4c168c5f6e4d02a4fdbdd66451f841~mv2.jpg) | artofpets.com.sg/graduates | upscaled 1.94x Lanczos |
| `img/grad-charlene-{480}.webp` | 528x960 | [3f8b42_00d918b4085a46cea317238c96ec8984~mv2.jpg](https://static.wixstatic.com/media/3f8b42_00d918b4085a46cea317238c96ec8984~mv2.jpg) | artofpets.com.sg/graduates |  |
| `img/grad-0203-{480}.webp` | 1328x747 | [3f8b42_bfe55b1ca9e44c65b2e64813414e0be8~mv2.jpg](https://static.wixstatic.com/media/3f8b42_bfe55b1ca9e44c65b2e64813414e0be8~mv2.jpg) | artofpets.com.sg/graduates |  |
| `img/grad-geraldine-{480}.webp` | 960x540 | [3f8b42_cdd9610416504291af81ff54f058a821~mv2.jpg](https://static.wixstatic.com/media/3f8b42_cdd9610416504291af81ff54f058a821~mv2.jpg) | artofpets.com.sg/graduates |  |
| `img/grad-chloe-{480}.webp` | 1328x747 | [3f8b42_01c6ca1072144837a664966acf325ca4~mv2.jpg](https://static.wixstatic.com/media/3f8b42_01c6ca1072144837a664966acf325ca4~mv2.jpg) | artofpets.com.sg/graduates |  |
| `img/grad-winnie-{480}.webp` | 720x960 | [3f8b42_f64d7e88d6564827aa7b6e6643245b8e~mv2.jpg](https://static.wixstatic.com/media/3f8b42_f64d7e88d6564827aa7b6e6643245b8e~mv2.jpg) | artofpets.com.sg/graduates |  |
| `img/grad-cheryl-zheng-{480}.webp` | 720x960 | [3f8b42_09e3625b14f949cf8f36550152e448ea~mv2.jpg](https://static.wixstatic.com/media/3f8b42_09e3625b14f949cf8f36550152e448ea~mv2.jpg) | artofpets.com.sg/graduates |  |
| `img/grad-michelle-{480}.webp` | 960x540 | [3f8b42_4d5201c74b8e4f2aabb0cc3f8439b656~mv2.jpg](https://static.wixstatic.com/media/3f8b42_4d5201c74b8e4f2aabb0cc3f8439b656~mv2.jpg) | artofpets.com.sg/graduates |  |
| `img/grad-ken-tng-{480}.webp` | 720x960 | [3f8b42_6e168d52f5e6492ca57c41040090cf2f~mv2.jpg](https://static.wixstatic.com/media/3f8b42_6e168d52f5e6492ca57c41040090cf2f~mv2.jpg) | artofpets.com.sg/graduates |  |
| `img/grad-koh-chee-siong-{480}.webp` | 960x540 | [3f8b42_b91cec9ac3eb4b52a87824ce812e6997~mv2.jpg](https://static.wixstatic.com/media/3f8b42_b91cec9ac3eb4b52a87824ce812e6997~mv2.jpg) | artofpets.com.sg/graduates |  |
| `img/salon-team-{960,1600,2400}.webp` | 3000x1500 | [3f8b42_4c9db708e2b740f88c0d379f612c7063~mv2.jpg](https://static.wixstatic.com/media/3f8b42_4c9db708e2b740f88c0d379f612c7063~mv2.jpg) | artofpets.com.sg/professional-pet-grooming |  |
| `img/size-small-{400}.webp` | 640x640 | [3f8b42_3aa42cfd80f84c48bbaf1ae0e8c06d3f~mv2.jpg](https://static.wixstatic.com/media/3f8b42_3aa42cfd80f84c48bbaf1ae0e8c06d3f~mv2.jpg) | artofpets.com.sg/professional-pet-grooming |  |
| `img/size-medium-{400}.webp` | 640x640 | [3f8b42_019e16f5c1f04230bf830e412c2d1223~mv2.jpg](https://static.wixstatic.com/media/3f8b42_019e16f5c1f04230bf830e412c2d1223~mv2.jpg) | artofpets.com.sg/professional-pet-grooming |  |
| `img/size-large-{400,800}.webp` | 4323x2882 | [b181e18a430c43afa6342d136860f0e8.jpg](https://static.wixstatic.com/media/b181e18a430c43afa6342d136860f0e8.jpg) | artofpets.com.sg/professional-pet-grooming | cropped |
| `img/ayurveda-1-{400}.webp` | 1512x2016 | [3f8b42_b4c4893be16f4f2d863fe447dbe372a5~mv2_d_1512_2016_s_2.jpg](https://static.wixstatic.com/media/3f8b42_b4c4893be16f4f2d863fe447dbe372a5~mv2_d_1512_2016_s_2.jpg) | artofpets.com.sg/professional-pet-grooming |  |
| `img/ayurveda-2-{600}.webp` | 2016x1512 | [3f8b42_481bd307788248b1999b3c189d13d0ba~mv2_d_2016_1512_s_2.jpg](https://static.wixstatic.com/media/3f8b42_481bd307788248b1999b3c189d13d0ba~mv2_d_2016_1512_s_2.jpg) | artofpets.com.sg/professional-pet-grooming |  |
| `img/ayurveda-3-{400}.webp` | 1512x2016 | [3f8b42_b5350e37954e4a918eb7287708022ccb~mv2_d_1512_2016_s_2.jpg](https://static.wixstatic.com/media/3f8b42_b5350e37954e4a918eb7287708022ccb~mv2_d_1512_2016_s_2.jpg) | artofpets.com.sg/professional-pet-grooming |  |
| `img/ayurveda-4-{400}.webp` | 1512x2016 | [3f8b42_9b1991371e4f4335a619268c2e8e16c8~mv2_d_1512_2016_s_2.jpg](https://static.wixstatic.com/media/3f8b42_9b1991371e4f4335a619268c2e8e16c8~mv2_d_1512_2016_s_2.jpg) | artofpets.com.sg/professional-pet-grooming |  |
| `img/groomer-park-{500,900}.webp` | 3726x5294 | [3f8b42_f27a64653c00411b976614ec39c5d0a5~mv2.jpg](https://static.wixstatic.com/media/3f8b42_f27a64653c00411b976614ec39c5d0a5~mv2.jpg) | artofpets.com.sg/ | cropped |
| `img/groomer-kimberly-{500,900}.webp` | 2000x3000 | [3f8b42_3390f4770c444a5abb078998fa5b8687~mv2.jpg](https://static.wixstatic.com/media/3f8b42_3390f4770c444a5abb078998fa5b8687~mv2.jpg) | artofpets.com.sg/about-our-groomers | cropped |
| `img/groomer-wilson-{500,900}.webp` | 3697x5603 | [3f8b42_0d51ae8162d742e9954e6b7385f10ae3~mv2.jpeg](https://static.wixstatic.com/media/3f8b42_0d51ae8162d742e9954e6b7385f10ae3~mv2.jpeg) | artofpets.com.sg/about-our-groomers | cropped |
| `img/groomer-wei-liang-{500,900}.webp` | 2000x3000 | [3f8b42_3232f4eb4ca94f4abfce3b41780acc7a~mv2.jpg](https://static.wixstatic.com/media/3f8b42_3232f4eb4ca94f4abfce3b41780acc7a~mv2.jpg) | artofpets.com.sg/about-our-groomers | cropped |
| `img/groomer-xin-lei-{500,900}.webp` | 3587x5599 | [3f8b42_d6c2ea7d6f4146b78ce4aac1ee9d87c5~mv2.jpeg](https://static.wixstatic.com/media/3f8b42_d6c2ea7d6f4146b78ce4aac1ee9d87c5~mv2.jpeg) | artofpets.com.sg/about-our-groomers | cropped |
| `img/style-bichon-show-{600}.webp` | 640x640 | [3f8b42_b56bc83ebbb8490e9d79f14dce476807~mv2.jpg](https://static.wixstatic.com/media/3f8b42_b56bc83ebbb8490e9d79f14dce476807~mv2.jpg) | artofpets.com.sg/soofurmodel |  |
| `img/model-poodle-bed-{600}.webp` | 640x640 | [3f8b42_60b26c82173842c5902d91c00405ae32~mv2.jpg](https://static.wixstatic.com/media/3f8b42_60b26c82173842c5902d91c00405ae32~mv2.jpg) | artofpets.com.sg/soofurmodel |  |
| `img/model-toy-poodle-{600}.webp` | 640x640 | [3f8b42_d4066cc33faf42aea8eb7394a6cf97e9~mv2.jpg](https://static.wixstatic.com/media/3f8b42_d4066cc33faf42aea8eb7394a6cf97e9~mv2.jpg) | artofpets.com.sg/soofurmodel |  |
| `img/model-pom-{600}.webp` | 640x639 | [3f8b42_5b52e68d968944b0b8859d37f58a93a7~mv2.jpg](https://static.wixstatic.com/media/3f8b42_5b52e68d968944b0b8859d37f58a93a7~mv2.jpg) | artofpets.com.sg/soofurmodel |  |
| `img/model-grey-poodle-{500}.webp` | 500x500 | [3f8b42_35c304b0c5744e06a8d5ebee0cd9e3af~mv2.jpg](https://static.wixstatic.com/media/3f8b42_35c304b0c5744e06a8d5ebee0cd9e3af~mv2.jpg) | artofpets.com.sg/soofurmodel |  |
| `img/model-white-poodle-{600}.webp` | 640x640 | [3f8b42_d85516d08bbb4d8bb559c336791679e5~mv2.jpg](https://static.wixstatic.com/media/3f8b42_d85516d08bbb4d8bb559c336791679e5~mv2.jpg) | artofpets.com.sg/soofurmodel |  |
| `img/model-bichon-{600}.webp` | 640x640 | [3f8b42_8228a60460504481a86c4191caf7cbe8~mv2.jpg](https://static.wixstatic.com/media/3f8b42_8228a60460504481a86c4191caf7cbe8~mv2.jpg) | artofpets.com.sg/soofurmodel |  |
| `img/style-poodle-lamb-{600}.webp` | 640x640 | [3f8b42_856543259cf14f0991418961cdc96559~mv2.jpg](https://static.wixstatic.com/media/3f8b42_856543259cf14f0991418961cdc96559~mv2.jpg) | artofpets.com.sg/soofurmodel |  |
| `img/style-pom-round-{600}.webp` | 977x977 | [3f8b42_17b0692a307b44789af82799a9c565a7.jpg](https://static.wixstatic.com/media/3f8b42_17b0692a307b44789af82799a9c565a7.jpg) | artofpets.com.sg/soofurmodel |  |
| `img/style-poodle-diaper-{600}.webp` | 3024x3024 | [3f8b42_e9cf7accaa6c4480861db514da958d2e~mv2_d_3024_3024_s_4_2.jpg](https://static.wixstatic.com/media/3f8b42_e9cf7accaa6c4480861db514da958d2e~mv2_d_3024_3024_s_4_2.jpg) | artofpets.com.sg/soofurmodel |  |
| `img/style-poodle-lamb-2-{600}.webp` | 2016x1512 | [3f8b42_f50cd6c624494fbebdd13807f09f9628~mv2_d_1512_2016_s_2.jpg](https://static.wixstatic.com/media/3f8b42_f50cd6c624494fbebdd13807f09f9628~mv2_d_1512_2016_s_2.jpg) | artofpets.com.sg/soofurmodel |  |
| `img/style-poodle-teddy-{600}.webp` | 640x640 | [3f8b42_85833a99b1ce4b7b8a0bebc584630676~mv2.jpg](https://static.wixstatic.com/media/3f8b42_85833a99b1ce4b7b8a0bebc584630676~mv2.jpg) | artofpets.com.sg/soofurmodel |  |
| `img/style-pom-teddy-{600}.webp` | 640x640 | [3f8b42_24046cdba5184e089af27cef6582a123~mv2.jpg](https://static.wixstatic.com/media/3f8b42_24046cdba5184e089af27cef6582a123~mv2.jpg) | artofpets.com.sg/ |  |
| `img/style-schnauzer-{600}.webp` | 640x640 | [3f8b42_9a7884a1dc1a49bea1504d5a6a4d21c2~mv2.jpg](https://static.wixstatic.com/media/3f8b42_9a7884a1dc1a49bea1504d5a6a4d21c2~mv2.jpg) | artofpets.com.sg/soofurmodel |  |
| `img/style-poodle-mushroom-{600}.webp` | 640x640 | [3f8b42_5c5a3ff3dada483a98ad4f855038e76c~mv2.jpg](https://static.wixstatic.com/media/3f8b42_5c5a3ff3dada483a98ad4f855038e76c~mv2.jpg) | artofpets.com.sg/soofurmodel |  |
| `img/pup-ron-{500,900}.webp` | 3414x5120 | [929849_925b7dacb3a84327aecc078a91e5c65e~mv2.jpeg](https://static.wixstatic.com/media/929849_925b7dacb3a84327aecc078a91e5c65e~mv2.jpeg) | artofpets.com.sg/puppies-0 |  |
| `img/pup-hermione-{500,900}.webp` | 3414x5120 | [929849_624e625d2b414514a680262b984ffe39~mv2.jpeg](https://static.wixstatic.com/media/929849_624e625d2b414514a680262b984ffe39~mv2.jpeg) | artofpets.com.sg/puppies-0 |  |
| `img/pup-harry-{500,900}.webp` | 3414x5120 | [929849_70303e791b884468b65622d70e6ad40e~mv2.jpeg](https://static.wixstatic.com/media/929849_70303e791b884468b65622d70e6ad40e~mv2.jpeg) | artofpets.com.sg/puppies-0 |  |
| `img/pup-kueh-litter-{800,1400}.webp` | 4219x3410 | [929849_5095f40160c04cc19379f266a55ed1eb~mv2.jpeg](https://static.wixstatic.com/media/929849_5095f40160c04cc19379f266a55ed1eb~mv2.jpeg) | artofpets.com.sg/puppies-0 |  |
| `img/pup-kueh-1-{400,700}.webp` | 6000x4000 | [929849_8a039bff5ef9497e95ec424d1946d2d6~mv2.jpg](https://static.wixstatic.com/media/929849_8a039bff5ef9497e95ec424d1946d2d6~mv2.jpg) | artofpets.com.sg/puppies-0 |  |
| `img/pup-kueh-2-{400,700}.webp` | 3294x4000 | [929849_1d5c3fe0ab534ce8886fb746848b14b4~mv2.jpg](https://static.wixstatic.com/media/929849_1d5c3fe0ab534ce8886fb746848b14b4~mv2.jpg) | artofpets.com.sg/puppies-0 |  |
| `img/pup-kueh-3-{400,700}.webp` | 6000x4000 | [929849_06edfb79385647efa71271cfa610d1c7~mv2.jpeg](https://static.wixstatic.com/media/929849_06edfb79385647efa71271cfa610d1c7~mv2.jpeg) | artofpets.com.sg/puppies-0 |  |
| `img/pup-kueh-4-{400,700}.webp` | 6000x4000 | [929849_cbb52b3170654cd4a69c240dfed74907~mv2.jpeg](https://static.wixstatic.com/media/929849_cbb52b3170654cd4a69c240dfed74907~mv2.jpeg) | artofpets.com.sg/puppies-0 |  |
| `img/pup-kueh-5-{400,700}.webp` | 6000x4000 | [929849_9abece6f055946a5897408067a8fc0c1~mv2.jpeg](https://static.wixstatic.com/media/929849_9abece6f055946a5897408067a8fc0c1~mv2.jpeg) | artofpets.com.sg/puppies-0 |  |
| `img/pup-ebony-{500,900}.webp` | 6000x4000 | [929849_961f143399b64c799d417ff9944627b6~mv2.jpg](https://static.wixstatic.com/media/929849_961f143399b64c799d417ff9944627b6~mv2.jpg) | artofpets.com.sg/puppies-0 |  |
| `img/pup-golden-{500,900}.webp` | 6000x4000 | [929849_905de379521e42e9adb489aa65e0dbfc~mv2.jpg](https://static.wixstatic.com/media/929849_905de379521e42e9adb489aa65e0dbfc~mv2.jpg) | artofpets.com.sg/puppies-0 |  |
| `img/pup-baby-{500,900}.webp` | 6000x4000 | [929849_4bd27354c62345d4b54162323cd1449f~mv2.jpg](https://static.wixstatic.com/media/929849_4bd27354c62345d4b54162323cd1449f~mv2.jpg) | artofpets.com.sg/puppies-0 |  |
| `img/pup-jinu-{500,900}.webp` | 6000x4000 | [929849_617e24a69482474cbc2299fb0aa6e8a7~mv2.jpg](https://static.wixstatic.com/media/929849_617e24a69482474cbc2299fb0aa6e8a7~mv2.jpg) | artofpets.com.sg/puppies-0 |  |
| `img/pup-teacup-maltese-{500,900}.webp` | 3414x5120 | [929849_a53e1fdc7d324f77b8c7507cc443976f~mv2.jpeg](https://static.wixstatic.com/media/929849_a53e1fdc7d324f77b8c7507cc443976f~mv2.jpeg) | artofpets.com.sg/puppies-0 |  |
| `img/pup-namu-litter-{800,1400}.webp` | 3003x3102 | [929849_58efc8edb13d423986848f2b7201bb2f~mv2.jpeg](https://static.wixstatic.com/media/929849_58efc8edb13d423986848f2b7201bb2f~mv2.jpeg) | artofpets.com.sg/puppies-0 |  |
| `img/pup-namu-1-{400,700}.webp` | 3413x5120 | [929849_fae4e704131e4b218d2a06ca3f63a7ab~mv2.jpeg](https://static.wixstatic.com/media/929849_fae4e704131e4b218d2a06ca3f63a7ab~mv2.jpeg) | artofpets.com.sg/puppies-0 |  |
| `img/pup-namu-2-{400,700}.webp` | 3413x5120 | [929849_807ad97ec0bf49aaace6a51a793c8117~mv2.jpeg](https://static.wixstatic.com/media/929849_807ad97ec0bf49aaace6a51a793c8117~mv2.jpeg) | artofpets.com.sg/puppies-0 |  |
| `img/pup-namu-3-{400,700}.webp` | 2850x3994 | [929849_8ad1b4b1cf954476b0a8301959f143f2~mv2.jpeg](https://static.wixstatic.com/media/929849_8ad1b4b1cf954476b0a8301959f143f2~mv2.jpeg) | artofpets.com.sg/puppies-0 |  |
| `img/pup-cocker-litter-{800,1400}.webp` | 5120x3660 | [929849_5b2012c5b6ca4f818a702e5a6c704cd9~mv2.jpeg](https://static.wixstatic.com/media/929849_5b2012c5b6ca4f818a702e5a6c704cd9~mv2.jpeg) | artofpets.com.sg/puppies-0 |  |
| `img/pup-cocker-1-{400,700}.webp` | 3414x5120 | [929849_7cdc8458528d40a88363facb2ee66c61~mv2.jpeg](https://static.wixstatic.com/media/929849_7cdc8458528d40a88363facb2ee66c61~mv2.jpeg) | artofpets.com.sg/puppies-0 |  |
| `img/pup-cocker-2-{400,700}.webp` | 3414x5120 | [929849_338cbca9ce604659a7d6548547678374~mv2.jpeg](https://static.wixstatic.com/media/929849_338cbca9ce604659a7d6548547678374~mv2.jpeg) | artofpets.com.sg/puppies-0 |  |
| `img/pup-cocker-4-{400,700}.webp` | 3414x5120 | [929849_3b9d393d33704c8a875b179016ab574f~mv2.jpeg](https://static.wixstatic.com/media/929849_3b9d393d33704c8a875b179016ab574f~mv2.jpeg) | artofpets.com.sg/puppies-0 |  |
| `img/pup-bichon-2024-{800,1400}.webp` | 1440x959 | [929849_a78f490f30fb4222b03f6a637a66a8d7~mv2.jpeg](https://static.wixstatic.com/media/929849_a78f490f30fb4222b03f6a637a66a8d7~mv2.jpeg) | artofpets.com.sg/puppies-0 |  |
| `img/pup-pom-1-{400,700}.webp` | 1286x1600 | [3f8b42_8a59c66c433141358f861607315e7100~mv2.jpeg](https://static.wixstatic.com/media/3f8b42_8a59c66c433141358f861607315e7100~mv2.jpeg) | artofpets.com.sg/puppies-0 |  |
| `img/pup-pom-2-{400,700}.webp` | 1286x1600 | [3f8b42_d71c2b0272c54719a3169f5665751524~mv2.jpeg](https://static.wixstatic.com/media/3f8b42_d71c2b0272c54719a3169f5665751524~mv2.jpeg) | artofpets.com.sg/puppies-0 |  |
| `img/pup-maltese-1-{400,700}.webp` | 856x1284 | [3f8b42_fb5496bc18bd421e8a18be5650ceed04~mv2.jpeg](https://static.wixstatic.com/media/3f8b42_fb5496bc18bd421e8a18be5650ceed04~mv2.jpeg) | artofpets.com.sg/puppies-0 |  |
| `img/pup-maltese-2-{400,700}.webp` | 940x1284 | [3f8b42_fae646a8955c4fa48b8ab911cd0f0587~mv2.jpeg](https://static.wixstatic.com/media/3f8b42_fae646a8955c4fa48b8ab911cd0f0587~mv2.jpeg) | artofpets.com.sg/puppies-0 |  |
| `img/pup-silver-poodle-{400,700}.webp` | 1099x1600 | [3f8b42_4e802c7a6c1b444da7bf42f378cba4d8~mv2.jpeg](https://static.wixstatic.com/media/3f8b42_4e802c7a6c1b444da7bf42f378cba4d8~mv2.jpeg) | artofpets.com.sg/puppies-0 |  |
| `img/pup-silver-beige-{400,700}.webp` | 1620x1080 | [3f8b42_a120f5a53bf046ce97bb5b79ddf319a3~mv2.jpeg](https://static.wixstatic.com/media/3f8b42_a120f5a53bf046ce97bb5b79ddf319a3~mv2.jpeg) | artofpets.com.sg/puppies-0 |  |
| `img/pup-bichon-3m-{400,700}.webp` | 1620x1080 | [3f8b42_247c93d2d02a40309dd3a6d31e305930~mv2.jpg](https://static.wixstatic.com/media/3f8b42_247c93d2d02a40309dd3a6d31e305930~mv2.jpg) | artofpets.com.sg/puppies-0 |  |
| `img/match-latte-toast-{500,900}.webp` | 1024x768 | [3f8b42_dee030a09a0e4c769126284039f508d2~mv2.jpeg](https://static.wixstatic.com/media/3f8b42_dee030a09a0e4c769126284039f508d2~mv2.jpeg) | artofpets.com.sg/puppies-0 |  |
| `img/match-walabi-{500,900}.webp` | 1600x1280 | [3f8b42_083d948ad9bb438c9db1c562cf8e7fe3~mv2.jpeg](https://static.wixstatic.com/media/3f8b42_083d948ad9bb438c9db1c562cf8e7fe3~mv2.jpeg) | artofpets.com.sg/puppies-0 |  |
| `img/match-kiara-{500,900}.webp` | 1440x1440 | [3f8b42_33a287f1d80b499686479389a77acb19~mv2.jpg](https://static.wixstatic.com/media/3f8b42_33a287f1d80b499686479389a77acb19~mv2.jpg) | artofpets.com.sg/puppies-0 |  |
| `img/match-jang-gun-{500,900}.webp` | 2048x1638 | [3f8b42_23845cc631e14143b8c4b7910bed0f9b~mv2.jpg](https://static.wixstatic.com/media/3f8b42_23845cc631e14143b8c4b7910bed0f9b~mv2.jpg) | artofpets.com.sg/puppies-0 |  |
| `img/match-maverick-{500,900}.webp` | 5906x4949 | [3f8b42_4b9e418886e8477daf9566632915db96~mv2.jpeg](https://static.wixstatic.com/media/3f8b42_4b9e418886e8477daf9566632915db96~mv2.jpeg) | artofpets.com.sg/puppies-0 |  |
| `img/match-uno-{500,768}.webp` | 768x1024 | [3f8b42_c69b141fed6a431c99ab32299164743f~mv2.jpeg](https://static.wixstatic.com/media/3f8b42_c69b141fed6a431c99ab32299164743f~mv2.jpeg) | artofpets.com.sg/puppies-0 |  |
| `img/match-top-gun-{500,900}.webp` | 1192x1600 | [3f8b42_0f5c5dd42f6f479c964c51e40d85a0b2~mv2.jpeg](https://static.wixstatic.com/media/3f8b42_0f5c5dd42f6f479c964c51e40d85a0b2~mv2.jpeg) | artofpets.com.sg/puppies-0 |  |
| `img/match-k1-{500,900}.webp` | 1080x864 | [3f8b42_5a81d55aa164493a843b7118b1ec9831~mv2.jpeg](https://static.wixstatic.com/media/3f8b42_5a81d55aa164493a843b7118b1ec9831~mv2.jpeg) | artofpets.com.sg/puppies-0 |  |
| `img/match-melody-{500,700}.webp` | 751x652 | [3f8b42_c7f49a126bc142d6ae0f0448603e0d2a~mv2.jpg](https://static.wixstatic.com/media/3f8b42_c7f49a126bc142d6ae0f0448603e0d2a~mv2.jpg) | artofpets.com.sg/puppies-0 |  |
| `img/match-hit-{500,900}.webp` | 2048x1028 | [3f8b42_6a0ae843245249ac92058844a4ad381c~mv2.jpeg](https://static.wixstatic.com/media/3f8b42_6a0ae843245249ac92058844a4ad381c~mv2.jpeg) | artofpets.com.sg/puppies-0 |  |
| `img/match-jasmine-{500,900}.webp` | 1066x1600 | [3f8b42_f2c14de2038a44f99f17dbf050e5b94a~mv2.jpg](https://static.wixstatic.com/media/3f8b42_f2c14de2038a44f99f17dbf050e5b94a~mv2.jpg) | artofpets.com.sg/puppies-0 |  |
| `img/match-ice-chu-{500,900}.webp` | 960x1280 | [3f8b42_7da670af8bfc4810b459f4febd4b5dee~mv2.jpg](https://static.wixstatic.com/media/3f8b42_7da670af8bfc4810b459f4febd4b5dee~mv2.jpg) | artofpets.com.sg/puppies-0 |  |
| `img/match-lemon-{500,900}.webp` | 2250x3000 | [3f8b42_b596ace3c6b3402b87d4a17ea851091f~mv2.jpg](https://static.wixstatic.com/media/3f8b42_b596ace3c6b3402b87d4a17ea851091f~mv2.jpg) | artofpets.com.sg/puppies-0 |  |
| `img/mini-bichons-{557}.webp` | 557x554 | [3f8b42_083601e8c36544afb885621fd239fe91~mv2.jpeg](https://static.wixstatic.com/media/3f8b42_083601e8c36544afb885621fd239fe91~mv2.jpeg) | artofpets.com.sg/puppies-0 |  |
| `img/sonador-{960,1600}.webp` | 3000x2000 | [929849_9d5d940fbd3d4d24a2c92bbbb67863b8~mv2.jpg](https://static.wixstatic.com/media/929849_9d5d940fbd3d4d24a2c92bbbb67863b8~mv2.jpg) | artofpets.com.sg/puppies-0 |  |
| `img/show-team-2016-{800,1400}.webp` | 3000x2250 | [3f8b42_8a944bfff11c418db2244a340129f97b~mv2.jpg](https://static.wixstatic.com/media/3f8b42_8a944bfff11c418db2244a340129f97b~mv2.jpg) | artofpets.com.sg/dog-show |  |
| `img/show-huimang-{500,711}.webp` | 711x960 | [3f8b42_0b8cd9b40f69432093a2067cf52b82e4~mv2.jpg](https://static.wixstatic.com/media/3f8b42_0b8cd9b40f69432093a2067cf52b82e4~mv2.jpg) | artofpets.com.sg/dog-show |  |
| `img/show-park-handling-{600,960}.webp` | 960x960 | [3f8b42_e6ee37a798cc4762b7ee6a02099deabb~mv2.jpg](https://static.wixstatic.com/media/3f8b42_e6ee37a798cc4762b7ee6a02099deabb~mv2.jpg) | artofpets.com.sg/dog-show |  |
| `img/show-fci-aku-{640,960}.webp` | 960x720 | [3f8b42_3969f1e115a11b39ae140138ccbf0863.jpg](https://static.wixstatic.com/media/3f8b42_3969f1e115a11b39ae140138ccbf0863.jpg) | artofpets.com.sg/dog-show |  |
| `img/show-dogshow-2024-{800,1400}.webp` | 3000x2400 | [929849_074ab4acb63240f5bb67cd5f48e41508~mv2.jpg](https://static.wixstatic.com/media/929849_074ab4acb63240f5bb67cd5f48e41508~mv2.jpg) | artofpets.com.sg/dog-show |  |
| `img/show-ring-1-{500,900}.webp` | 2400x3000 | [929849_1b12e471f7a24fa5922fd12bd5e3a12e~mv2.jpg](https://static.wixstatic.com/media/929849_1b12e471f7a24fa5922fd12bd5e3a12e~mv2.jpg) | artofpets.com.sg/dog-show |  |
| `img/show-ring-2-{500,900}.webp` | 2400x3000 | [929849_2b8502f6056940368d42ae4ff3e95674~mv2.jpg](https://static.wixstatic.com/media/929849_2b8502f6056940368d42ae4ff3e95674~mv2.jpg) | artofpets.com.sg/dog-show |  |
| `img/show-ring-3-{500,900}.webp` | 2400x3000 | [929849_476c6193b5f64b67bff2d6fcdd730f6a~mv2.jpg](https://static.wixstatic.com/media/929849_476c6193b5f64b67bff2d6fcdd730f6a~mv2.jpg) | artofpets.com.sg/dog-show |  |
| `img/show-ring-4-{500,900}.webp` | 2000x3000 | [929849_ad1b0ae9e1f24dd1a88e822e1a137a25~mv2.jpg](https://static.wixstatic.com/media/929849_ad1b0ae9e1f24dd1a88e822e1a137a25~mv2.jpg) | artofpets.com.sg/dog-show |  |
| `img/show-ring-5-{800,1400}.webp` | 3000x2000 | [929849_b030cdd412444619af0d510bba4ea686~mv2.jpg](https://static.wixstatic.com/media/929849_b030cdd412444619af0d510bba4ea686~mv2.jpg) | artofpets.com.sg/dog-show |  |
| `img/show-ring-6-{500,900}.webp` | 2400x3000 | [929849_9338672003b346b181b3908d5f882ae8~mv2.jpg](https://static.wixstatic.com/media/929849_9338672003b346b181b3908d5f882ae8~mv2.jpg) | artofpets.com.sg/dog-show |  |
| `img/show-ring-7-{500,900}.webp` | 2400x3000 | [929849_6513819c596e42639f2edbbc36269b50~mv2.jpg](https://static.wixstatic.com/media/929849_6513819c596e42639f2edbbc36269b50~mv2.jpg) | artofpets.com.sg/dog-show |  |
| `img/show-ring-8-{800,1400}.webp` | 3000x2400 | [929849_74de8147eee943719a24555751054ce6~mv2.jpg](https://static.wixstatic.com/media/929849_74de8147eee943719a24555751054ce6~mv2.jpg) | artofpets.com.sg/dog-show |  |
| `img/show-ring-9-{800,1400}.webp` | 3000x2400 | [929849_238779df877d4846a4a465dd511a2a60~mv2.jpg](https://static.wixstatic.com/media/929849_238779df877d4846a4a465dd511a2a60~mv2.jpg) | artofpets.com.sg/dog-show |  |
| `img/prod-fci-manual-{400,700}.webp` | 745x531 | [929849_be8a854da5244112adf2803ad24d3998~mv2.png](https://static.wixstatic.com/media/929849_be8a854da5244112adf2803ad24d3998~mv2.png) | artofpets.com.sg/shop |  |
| `img/prod-skc-manual-{400,700}.webp` | 1024x997 | [929849_9e604ce2efe24112823ab18ac289e4a6~mv2.png](https://static.wixstatic.com/media/929849_9e604ce2efe24112823ab18ac289e4a6~mv2.png) | artofpets.com.sg/shop |  |
| `img/prod-mix-conditioner-{400,700}.webp` | 1100x1100 | [929849_f0377ef19fae4895a2ebdd2d9eb13e12~mv2.png](https://static.wixstatic.com/media/929849_f0377ef19fae4895a2ebdd2d9eb13e12~mv2.png) | artofpets.com.sg/shop |  |
| `img/prod-stripping-knife-{400,700}.webp` | 2890x2890 | [929849_59dd4436ac824711bf595955f2f125fd~mv2.png](https://static.wixstatic.com/media/929849_59dd4436ac824711bf595955f2f125fd~mv2.png) | artofpets.com.sg/shop |  |
| `img/prod-table-{400,700}.webp` | 1080x1080 | [929849_df25b1324d9d40bc9c75675f4b36bab9~mv2.png](https://static.wixstatic.com/media/929849_df25b1324d9d40bc9c75675f4b36bab9~mv2.png) | artofpets.com.sg/shop |  |
| `img/prod-cordoba-fucsia-{400}.webp` | 500x500 | [929849_6f2fbef087ee47249281831f8feb170d~mv2.png](https://static.wixstatic.com/media/929849_6f2fbef087ee47249281831f8feb170d~mv2.png) | artofpets.com.sg/shop |  |
| `img/prod-cordoba-cartoon-{400}.webp` | 500x500 | [929849_9bc859c3500a4e778b70fb0625806367~mv2.png](https://static.wixstatic.com/media/929849_9bc859c3500a4e778b70fb0625806367~mv2.png) | artofpets.com.sg/shop |  |
| `img/prod-pants-{400,700}.webp` | 1024x1024 | [929849_ee4f8e7bb5c64c34b631e989acc391ec~mv2.png](https://static.wixstatic.com/media/929849_ee4f8e7bb5c64c34b631e989acc391ec~mv2.png) | artofpets.com.sg/shop |  |
| `img/prod-gown-{400,700}.webp` | 959x959 | [929849_3773bb3f7b1c47e19ae13d1c235bc7a6~mv2.png](https://static.wixstatic.com/media/929849_3773bb3f7b1c47e19ae13d1c235bc7a6~mv2.png) | artofpets.com.sg/shop |  |
| `img/prod-comb-poodle-{400,700}.webp` | 1100x1100 | [929849_20e0fefe4c3d4857a18ca79bf24dc721~mv2.png](https://static.wixstatic.com/media/929849_20e0fefe4c3d4857a18ca79bf24dc721~mv2.png) | artofpets.com.sg/shop |  |
| `img/prod-comb-double-{400,700}.webp` | 2890x2890 | [929849_1e490c0747574d57afda7e54f564090d~mv2.png](https://static.wixstatic.com/media/929849_1e490c0747574d57afda7e54f564090d~mv2.png) | artofpets.com.sg/shop |  |
| `img/prod-comb-gold-{400,700}.webp` | 1668x1668 | [929849_8f8a90f0f8e240da80f698b959c0c5b2~mv2.png](https://static.wixstatic.com/media/929849_8f8a90f0f8e240da80f698b959c0c5b2~mv2.png) | artofpets.com.sg/shop |  |
| `img/prod-snap-on-combs-{400,700}.webp` | 1024x1024 | [929849_8078e6596e3341ea8b56f4a80a300e1f~mv2.png](https://static.wixstatic.com/media/929849_8078e6596e3341ea8b56f4a80a300e1f~mv2.png) | artofpets.com.sg/shop |  |
| `img/prod-carbon-comb-{400}.webp` | 500x500 | [929849_dd82441c85cb45fba49d1b8dbb7cf033~mv2.png](https://static.wixstatic.com/media/929849_dd82441c85cb45fba49d1b8dbb7cf033~mv2.png) | artofpets.com.sg/shop |  |
| `img/prod-keratin-{400,700}.webp` | 980x1010 | [929849_a8be4e36a8a14188aa5d3f5fe8f44d66~mv2.png](https://static.wixstatic.com/media/929849_a8be4e36a8a14188aa5d3f5fe8f44d66~mv2.png) | artofpets.com.sg/shop |  |
| `img/prod-exo-dryer-{400,700}.webp` | 1100x1100 | [929849_c3ecf341571b44e5811fd0ccbae74448~mv2.png](https://static.wixstatic.com/media/929849_c3ecf341571b44e5811fd0ccbae74448~mv2.png) | artofpets.com.sg/shop |  |
| `img/prod-paw-brothers-{400,700}.webp` | 1300x1300 | [929849_9f59744019a841af801a5ff563292a76~mv2.jpg](https://static.wixstatic.com/media/929849_9f59744019a841af801a5ff563292a76~mv2.jpg) | artofpets.com.sg/shop |  |
| `img/prod-silverline-{400,700}.webp` | 1000x1000 | [929849_6cd24880200b4844a4fec8380a244ed6~mv2.jpeg](https://static.wixstatic.com/media/929849_6cd24880200b4844a4fec8380a244ed6~mv2.jpeg) | artofpets.com.sg/shop |  |
| `img/prod-podium-red-{400,700}.webp` | 1100x1100 | [929849_8bbada07ffb240598ebe62fc6c0ba14b~mv2.png](https://static.wixstatic.com/media/929849_8bbada07ffb240598ebe62fc6c0ba14b~mv2.png) | artofpets.com.sg/shop |  |
| `img/prod-podium-black-{400,700}.webp` | 900x900 | [929849_8aeb1a5abfc541dc9b5064e52feae8bb~mv2.png](https://static.wixstatic.com/media/929849_8aeb1a5abfc541dc9b5064e52feae8bb~mv2.png) | artofpets.com.sg/shop |  |


## Drawn in code (not from the live site)

| File | What |
|---|---|
| `img/whatsapp.svg` | WhatsApp glyph, used as a CSS mask on WhatsApp buttons |
| `img/favicon.svg` | Letter A in the brand's charcoal and turquoise |

## Fonts

- **Nunito Sans** (Google Fonts, SIL Open Font License 1.1). The live site uses Avenir, a paid font; Nunito Sans is the closest open match.
- **Great Vibes** (Google Fonts, SIL Open Font License 1.1) for the "Live to Groom" and "We love puppies" script lines, matching the script on the live site.

## Libraries

- **GSAP 3.12.5 with ScrollTrigger**, loaded from jsDelivr on pages with parallax. GreenSock standard "no charge" licence (https://gsap.com/standard-license); the licence header stays in the CDN files. Used only for photo parallax, and skipped when the visitor prefers reduced motion.
