# MINEVORA — publiczny katalog serwerów Minecraft Java

Kanoniczne dane: `v4/data/servers.json` (JSON UTF-8; schema_version: 1).
Publiczny endpoint dla strony i launchera:

https://raw.githubusercontent.com/cubeverse12/cubeverse/main/v4/data/servers.json

Alias strony po opublikowaniu przez GitHub Pages:
https://minevora.pl/v4/data/servers.json

Katalog strony: https://minevora.pl/v4/serwery/

## Kontrakt JSON

- `schema_version`: liczba, obecnie 1.
- `edition`: "Java".
- `categories`: dozwolone kategorie, m.in. SkyBlock, BedWars, Survival, SMP, SkyWars, OneBlock, Lifesteal, BoxPvP, Duels, Parkour, Creative, Prison, RPG, Minigry i Inne.
- `items`: lista zatwierdzonych serwerów.
- Wpis: `id`, `name`, `address`, `category`, `description`, `version`, `website`, `featured` (bool), `created_at` (YYYY-MM-DD).

Launcher MINEVORA powinien pobierać ten sam endpoint przez HTTPS i walidować strukturę przed połączeniem z lokalnymi ulubionymi / własnymi serwerami. **Pobieranie nie oznacza, że kod launchera został już zmodyfikowany.** W razie niedostępności endpointu zachować lokalny cache, a status online odświeżać na żądanie. Nie dodawać adresów z publicznego katalogu automatycznie do lokalnej listy bez akcji użytkownika.

## Zgłoszenia i moderacja

1. Użytkownik wypełnia formularz na stronie i otwiera przygotowane zgłoszenie GitHub Issue, wymagające konta GitHub.
2. Moderator sprawdza publiczny adres, kategorię, treść, prawa do serwera i ryzyko spamu. Samo zaznaczenie checkboxa nie potwierdza własności.
3. Moderator nakłada etykietę `server-approved` (utworzyć ją w repozytorium, jeśli jej nie ma). Automatyzacja `.github/workflows/minevora-server-catalogue.yml` waliduje treść, deduplikuje adresy i dopisuje wpis do JSON.
4. Witryna czyta aktualne JSON z publicznego GitHub Raw (fallback na wersję GitHub Pages). Odczyt może być buforowany. Zgodnie z dokumentacją GitHub, commit wykonany przy użyciu GITHUB_TOKEN nie wywołuje sam ponownego procesu GitHub Pages, dlatego preferowany jest endpoint Raw.
5. Promocja: przycisk „Poproś o wyróżnienie” tworzy osobny Issue, ale **nie** włącza automatycznie flagi `featured`. Moderator ręcznie ustawia ją w JSON. Brak płatności ani mechanizmu kupowania wyróżnień.

Nie publikować niezatwierdzonych serwerów, adresów prywatnych ani fikcyjnych wartości online. Użytkownik nie musi podawać danych konta Minecraft. Publiczna strona i launcher mają wspólny katalog danych, ale lokalne profile, ulubione i historia pozostają odrębne.
