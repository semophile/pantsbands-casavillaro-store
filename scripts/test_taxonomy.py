"""Run: python -m unittest discover -s scripts"""

import unittest

from taxonomy import CV, PB, build_items, extract_price, extract_size, parse_item


def post(pid, title, size="M", price="ЦЕНА-35OO₽", cm="60", **extra):
    text = f"•\n{title}\n👕\n•Размер {size}\n‼️\n{price}\n‼️\n•Состояние 10/10\n(Без-нюансов)\nЗАМЕРЫ:\n—\nДлина по спине\n— {cm} см"
    return {"channel": "pantsbandsavailability", "id": pid, "post": f"x/{pid}", "photos": ["u"], "date": f"2026-12-{pid:02d}", "text": text, "replyTo": None, **extra}


class Sorting(unittest.TestCase):
    def check(self, title, maison, category, kind, own_house=False):
        it = parse_item(post(1, title), own_house)
        self.assertEqual((it["maison"], it["category"], it["kind"]), (maison, category, kind), title)

    def test_words_inside_words(self):
        self.check("NIKE VINTAGE BAGGY PANTS", PB, "pants", "Штаны")
        self.check("CALVIN KLEIN BAGGY JEANS 09’s", PB, "pants", "Джинсы")
        self.check("POLO RALPH LAUREN BURGUNDY SHAWL-COLLAR PULLOVER SWEATER", PB, "knit", "Свитер")
        self.check("MONCLER MAYA SHORT DOWN JACKET", CV, "puffers", "Пуховик")
        self.check("ОРИГИНАЛЬНЫЕ КОМБИНИРОВАННЫЕ ПЕРЧАТКИ PRADA", CV, "accessories", "Перчатки", own_house=True)
        self.check("ДЖИНСОВКА ARMANI JEANS by ITALY", PB, "outerwear", "Джинсовка")
        self.check("POLO RALPH LAUREN HODDIE", PB, "hoodies", "Худи")
        self.check("SWEATSHIRT CARHARTT x DUCK DOWN BIG LOGO", PB, "hoodies", "Свитшот")
        self.check("DICKIES CARGO SHORTS", PB, "pants", "Шорты")
        self.check("ДВУСТОРОННИЙ ЗИМНИЙ ПУХОВИК HELLY HANSEN", PB, "outerwear", "Пуховик")

    def test_houses(self):
        self.check("ВИНТАЖНЫЕ ОЧКИ CHRISTIAN DIOR", CV, "accessories", "Очки")
        self.check("ОРИГИНАЛЬНАЯ ШАПКА-БИНИ POLO RALPH LAUREN", CV, "hats", "Шапка-бини", own_house=True)

    def test_price_and_size(self):
        self.assertEqual(extract_price("ЦЕНА-15.OОО₽"), 15000)
        self.assertEqual(extract_size("•Размер M| COND 9/10"), ("M", ["M"]))
        self.assertEqual(extract_size("•Размер М-L"), ("M–L", ["M", "L"]))
        self.assertEqual(extract_size("•Размер 45EUR| 12US| 29см"), ("45 EU", ["45"]))
        self.assertEqual(extract_size("•Размер ONE/SIZE"), ("One size", []))

    def test_reposts_and_sold(self):
        old, new = post(1, "OAKLEY CARGO PANTS", price="ЦЕНА-6OOO₽"), post(9, "OAKLEY CARGO PANTS", price="ЦЕНА-47OO₽ NEW!")
        self.assertEqual([x["price"] for x in build_items([], [new, old])], [4700])
        other = post(8, "OAKLEY CARGO PANTS", cm="71")
        self.assertEqual(len(build_items([], [new, other])), 2)
        reply = {**post(12, ""), "text": "❌ ПРОДАНО ❌", "photos": [], "replyTo": 9}
        self.assertEqual(build_items([], [reply, new, old]), [])


if __name__ == "__main__":
    unittest.main()
