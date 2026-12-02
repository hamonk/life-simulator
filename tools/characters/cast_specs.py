"""Writes one JSON spec per character into specs/ for gen_char.py."""
import json
import os

AGE_TEEN, AGE_ADULT = 0.30, 0.62


def ph(g, h, age=AGE_TEEN, muscle=0.5, weight=0.45, race=("caucasian",)):
    r = {"caucasian": 0.0, "asian": 0.0, "african": 0.0}
    for k in race:
        r[k] = 1.0 / len(race)
    return {"gender": g, "age": age, "muscle": muscle, "weight": weight, "height": h, "race": r}


M_SHOES = "culturalibre_sneakers"
F_SHOES = "punkduck_tennis_shoes"
C = {
    "player_m": (ph(1, 0.6, muscle=0.6), "young_caucasian_male", "culturalibre_hair_05", [90, 58, 34], "green",
                 {"elvs_male_logo_tshirt1": None, "punkduck_male_classic_jeans": [60, 76, 104], M_SHOES: None}),
    "player_f": (ph(0, 0.5), "young_caucasian_female", "long01", [226, 190, 120], "brown",
                 {"punkduck_v_neck_top": [123, 156, 196], "punkduck_female_tight_jeans": [47, 62, 87], F_SHOES: None}),
    "maddie": (ph(0, 0.55), "toigo_light_skin_female_bronze_with_makeup", "elvs_hazel_hair", [142, 66, 34], "brownlight",
               {"punkduck_off-shoulder_long-sleeve_top": [240, 182, 200], "frankyaye_mini_skirt_01": [244, 239, 230], "toigo_ballet_flats": None}),
    "tyler": (ph(1, 0.72, muscle=0.75), "young_caucasian_male2", "short02", [176, 138, 74], "blue",
              {"namuhekam_male_polo_shirt": [179, 32, 42], "elvs_jeans_straight_leg": [43, 58, 85], M_SHOES: None}),
    "jasmine": (ph(0, 0.42, race=("caucasian", "african")), "toigo_light_skin_female_bronze", "punkduck_alpha7_curly", [42, 26, 18], "brown",
                {"punkduck_high_neck_crop_top": [224, 169, 42], "punkduck_female_tight_jeans": [44, 44, 58], F_SHOES: None}),
    "ethan": (ph(1, 0.5, race=("asian",)), "young_asian_male", "culturalibre_hair_02", [21, 17, 14], "brown",
              {"toigo_basic_tucked_t-shirt": [124, 127, 134], "mindfront_male_trousers_1": [60, 58, 54], M_SHOES: None}),
    "chloe": (ph(0, 0.45), "toigo_light_skin_female_freckles", "toigo_blunt_bob", [160, 30, 40], "green",
              {"mindfront_knitted_sweater_01": [138, 44, 44], "punkduck_female_tight_jeans": [34, 34, 34], "toigo_ankle_boots_female": None}),
    "marcus": (ph(1, 0.7, muscle=0.7, race=("african",)), "young_african_male", "short01", [14, 10, 8], "brown",
               {"elvs_male_athletic_tank1": [232, 106, 28], "cortu_cargo_pants": [42, 42, 42], M_SHOES: None}),
    "riley": (ph(1, 0.6, weight=0.4), "young_caucasian_male", "short02", [20, 18, 16], "grey",
              {"punkduck_deathnote_t-shirt": [28, 28, 28], "elvs_jeans_straight_leg": [26, 29, 36], "toigo_ankle_boots_male": None}),
    "sophia": (ph(0, 0.4, race=("asian",)), "young_asian_female", "ponytail01", [13, 11, 10], "brown",
               {"punkduck_lace_up_blouse": [31, 44, 79], "toigo_tiered_mini_skirt": [42, 42, 42], "toigo_flats": None}),
    "jake": (ph(1, 0.68, muscle=0.7), "young_caucasian_male2", "short01", [122, 90, 58], "grey",
             {"elvs_male_muscle_shirt1": [21, 21, 26], "elvs_jeans_bootcut": [58, 66, 80], M_SHOES: None}),
    "ava": (ph(0, 0.4), "young_caucasian_female2", "elvs_lara_hair", [74, 44, 26], "brownlight",
            {"janexx_old_female_sweater": [239, 228, 208], "punkduck_female_tight_jeans": [74, 90, 120], F_SHOES: None}),
    "liam": (ph(1, 0.55), "toigo_light_skin_male_freckles", "o4saken_curly01", [92, 58, 34], "brownlight",
             {"elvs_male_shirt_untucked_bd1": [200, 150, 30], "mindfront_male_trousers_2": [58, 58, 58], M_SHOES: None}),
    "zoe": (ph(0, 0.6, muscle=0.65), "young_caucasian_female", "culturalibre_hair_13", [138, 106, 66], "bluegreen",
            {"female_sportsuit01": [29, 106, 58], F_SHOES: None}),
    "t_lopez": (ph(0, 0.48, AGE_ADULT, weight=0.55), "middleage_caucasian_female", "elvs_wavy_bob", [42, 26, 16], "brown",
                {"toigo_fisherman_sweater": [122, 30, 46], "mindfront_female_trousers_1": [34, 34, 34], "mindfront_shoes_oxford_female": None}),
    "t_harris": (ph(1, 0.6, AGE_ADULT + 0.1, weight=0.6), "middleage_caucasian_male", "short02", [154, 154, 154], "blue",
                 {"elvs_male_shirt_tie_tucked1": None, "elvs_male_trouser": [58, 58, 58], "mindfront_shoes_oxford_male": None}),
    "t_patel": (ph(0, 0.42, AGE_ADULT, weight=0.55), "middleage_asian_female", "rehmanpolanski_hair_bun_brown", [18, 12, 10], "brown",
                {"toigo_turtleneck_halter_top": [26, 122, 122], "toigo_wool_pants": [42, 42, 42], "mindfront_shoes_oxford_female": None}),
    "t_chen": (ph(0, 0.45, AGE_ADULT, race=("asian",)), "middleage_asian_female", "elvs_short_side_do", [10, 8, 8], "brown",
               {"mindfront_cardigan_long_open_front": [58, 58, 64], "mindfront_female_trousers_1": [42, 42, 46], "toigo_flats": None}),
    "t_dunn": (ph(1, 0.68, AGE_ADULT, muscle=0.7, weight=0.6), "middleage_caucasian_male", "short01", [106, 90, 74], "grey",
               {"elvs_male_athletic_tank1": [28, 42, 82], "elvs_male_trouser": [42, 42, 42], M_SHOES: None}),
    "t_okafor": (ph(1, 0.62, AGE_ADULT, race=("african",)), "middleage_african_male", "short01", [10, 8, 8], "brown",
                 {"namuhekam_male_polo_shirt": [90, 122, 168], "elvs_male_trouser": [58, 58, 58], "toigo_ankle_boots_male": None}),
}

os.makedirs("specs", exist_ok=True)
for cid, (phen, skin, hair, hair_rgb, eyes, clothes) in C.items():
    spec = {"id": cid, "phenotype": phen, "skin": skin, "hair": hair, "hair_rgb": hair_rgb, "eyes": eyes,
            "eyebrows": "eyebrow001" if phen["gender"] > 0.5 else "eyebrow010",
            "clothes": list(clothes), "tints": {k: v for k, v in clothes.items() if v}}
    json.dump(spec, open(f"specs/{cid}.json", "w"), indent=1)
print(len(C))
