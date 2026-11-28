# Security Policy

## Where KuroDog comes from

KuroDog is published only at https://github.com/kaidhar/KuroDog. Installers, when there are any, are attached to [its GitHub releases](https://github.com/kaidhar/KuroDog/releases); none have been published yet. KuroDog has no website, mirror or download server of its own, so treat any other site offering "KuroDog" downloads as unofficial.

The built-in update check only reads `https://api.github.com/repos/kaidhar/KuroDog/releases/latest` and only accepts release assets from `https://github.com/kaidhar/KuroDog/releases/download/` whose file name contains `KuroDog`. It never downloads KuroCat or anything from another host.

KuroDog is a fork of [KuroCat](https://github.com/qianyiai/KuroCat). For KuroCat itself, follow the security policy and official channels listed in the KuroCat repository.

## Reporting a vulnerability

Please report security issues through [GitHub private vulnerability reporting](https://github.com/kaidhar/KuroDog/security/advisories/new) on `kaidhar/KuroDog`, or open an issue if the problem is not sensitive. If the issue also affects upstream KuroCat, please report it to that project too.
