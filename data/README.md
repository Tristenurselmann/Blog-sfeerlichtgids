# Producten en prijzen: één bron

`products.json` is de enige bron voor productnamen, prijzen, voorraad en de prijsdatum op sfeerlichtgids.nl.
Dezelfde gegevens staan in Supabase (project sfeerlichtgids, tabel `affiliate_products`).

Werkwijze:
1. Haal prijs en voorraad op uit Magento Meerdanlicht (website 1, `catalog_product_index_price.final_price`, klantgroep 0).
2. Werk `products.json` bij en zet `gecontroleerd_op` op de datum van controle.
3. Draai `python3 scripts/products.py apply`: alle prijzen en prijsdatums op de pagina's worden gelijkgetrokken.
4. Draai `python3 scripts/products.py check` voor elke commit; die meldt afwijkingen en onbekende producten.
5. Werk dezelfde prijzen bij in Supabase `affiliate_products`.

Nieuw product op een pagina? Voeg het eerst toe aan `products.json`, anders meldt de check het als onbekend.
