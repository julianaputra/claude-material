---
id: d3-4
related: [d1-9, d3-0]
---

# Hooks

## Why This Matters

Di topik Gerbang terprogram, kamu belajar aturan emas ujian: penegakan terprogram mengalahkan panduan di prompt, dengan hook PreToolUse dan PostToolUse di Agent SDK sebagai contohnya. Claude Code punya mekanisme hook yang sama. Instruksi di CLAUDE.md seperti "jangan pernah jalankan `rm -rf`" biasanya diikuti, tapi tidak dijamin. Hook di Claude Code adalah perintah shell yang dijalankan otomatis di titik tertentu, dan Claude tidak bisa melewatinya. Setiap kali soal bertanya cara **menjamin** sebuah perilaku di Claude Code, jawabannya hampir selalu hook.

## Core Concepts

### Event hook

Hook dipasang pada **event**, yaitu titik tertentu dalam siklus kerja Claude Code.

- **PreToolUse:** sebelum tool dijalankan. Untuk memblokir operasi berbahaya atau menegakkan syarat kepatuhan
- **PostToolUse:** setelah tool selesai. Untuk linter, formatter, atau validasi output
- **UserPromptSubmit** (saat pengguna mengirim prompt), **Stop** (saat Claude akan selesai, misalnya untuk memastikan langkah wajib sudah dijalankan), **SubagentStop**, **PreCompact**, serta **SessionStart** dan **SessionEnd**

### Konfigurasi di settings.json

Hook ditulis di `settings.json` dengan susunan event → grup matcher → handler.

- **`matcher`** menyaring berdasarkan nama tool, misalnya `"Bash"` atau `"Edit|Write"`
- **`if`** mempersempit ke pemanggilan tertentu, misalnya `"Bash(rm *)"`
- Hook di `.claude/settings.json` project (di-commit) berlaku untuk seluruh tim. Hook di `~/.claude/settings.json` hanya pribadi
- Tidak ada event khusus untuk commit. "Test wajib sebelum commit" dibuat dengan PreToolUse pada `Bash` dengan `if` untuk `git commit`

### Exit code menentukan hasil

Script hook mengendalikan hasilnya lewat exit code.

- **Exit 0:** izinkan. Script juga bisa mengembalikan JSON untuk keputusan yang lebih rinci
- **Exit 2:** **blokir** aksinya. Alasannya disampaikan lewat stderr, atau lewat JSON `permissionDecision: "deny"` beserta alasannya
- Karena keputusannya diambil oleh script, hasilnya deterministik

## Jebakan Ujian

Kalau soal memakai kata JAMIN, SELALU, atau TIDAK PERNAH, jawabannya hook, bukan instruksi di CLAUDE.md. Jebakan lain: hook PostToolUse yang "melaporkan pelanggaran" setelah perintah berbahaya dijalankan. Kerusakannya sudah terjadi. Pemblokiran harus di PreToolUse. Jebakan ketiga: hook yang wajib untuk tim tapi ditaruh di `~/.claude/settings.json` pribadi.

## Worked Examples

Contoh pertama memblokir perintah berbahaya untuk seluruh tim. Contoh kedua memastikan kode selalu di-lint setelah diedit.

### Contoh 1: rm -rf tidak boleh dijalankan oleh siapa pun

Kebijakan tim: Claude Code tidak boleh pernah menjalankan `rm -rf`, untuk developer mana pun, tanpa pengecualian. Saat ini aturan itu hanya ditulis di CLAUDE.md.

1. **Kenali sinyalnya:** "Tidak boleh pernah, tanpa pengecualian" berarti penegakan. CLAUDE.md hanya probabilistik.
2. **Pilih event dan lingkup:** PreToolUse pada `Bash`, supaya pemblokiran terjadi sebelum perintah berjalan. Taruh di `.claude/settings.json` project yang di-commit, supaya berlaku untuk seluruh tim.
3. **Tulis script-nya:** Script membaca perintah dari input. Kalau mengandung `rm -rf`, script mengembalikan `permissionDecision: "deny"` beserta alasannya. Kalau tidak, script keluar dengan exit 0.

```bash
#!/bin/bash
# .claude/hooks/block-rm.sh: tolak penghapusan rekursif, izinkan yang lain
COMMAND=$(jq -r '.tool_input.command')
if echo "$COMMAND" | grep -q 'rm -rf'; then
  jq -n '{ hookSpecificOutput: {
    hookEventName: "PreToolUse",
    permissionDecision: "deny",
    permissionDecisionReason: "Perintah destruktif diblokir oleh kebijakan"
  } }'
else
  exit 0
fi
```

### Contoh 2: Lint otomatis setiap kali file diubah

Tim sering lupa menjalankan linter, dan instruksi "selalu jalankan eslint setelah mengedit" di CLAUDE.md kadang terlewat.

1. **Pilih event:** Lint harus terjadi setelah file berubah, jadi pakai PostToolUse.
2. **Pilih matcher:** File berubah lewat tool Edit atau Write, jadi `"matcher": "Edit|Write"`.
3. **Pasang di level project:** Tulis di `.claude/settings.json` project dan commit. Sekarang setiap edit oleh siapa pun di tim otomatis diikuti `npx eslint --fix`.

```json
{
  "hooks": {
    "PostToolUse": [{
      "matcher": "Edit|Write",
      "hooks": [{ "type": "command", "command": "npx eslint --fix" }]
    }]
  }
}
```

## Kuis

### Soal 1
Kebijakan: `rm -rf` tidak boleh pernah dijalankan oleh developer mana pun. Solusi yang tepat?

- [ ] Instruksi di CLAUDE.md project
  > Salah. Instruksi bersifat probabilistik.
- [ ] Hook PostToolUse yang melaporkan pelanggaran ke tim keamanan
  > Salah. Laporan datang setelah kerusakan terjadi.
- [x] Hook PreToolUse pada Bash di `.claude/settings.json` project yang memblokir perintah itu
  > Benar. Pemblokiran terjadi sebelum perintah berjalan, dan berlaku untuk seluruh tim.
- [ ] Hook PreToolUse pada Bash di `~/.claude/settings.json` milik ketua tim yang memblokir perintah itu
  > Salah. Hook pribadi tidak berlaku untuk anggota tim lain.

### Soal 2
Exit code berapa yang membuat script hook memblokir aksi?

- [ ] 0
  > Salah. Exit 0 berarti izinkan.
- [ ] 1
  > Salah. Yang ditetapkan untuk memblokir adalah exit 2.
- [x] 2
  > Benar. Alasannya disampaikan lewat stderr atau JSON `permissionDecision`.
- [ ] 404
  > Salah. Ini bukan exit code hook.

### Soal 3
Tim ingin test selalu dijalankan sebelum commit. Bagaimana memasangnya?

- [ ] Event `PreCommit`
  > Salah. Tidak ada event khusus untuk commit.
- [x] PreToolUse dengan matcher `Bash` dan `if` untuk `git commit`
  > Benar. Commit terjadi lewat Bash, jadi hook-nya dipasang di sana.
- [ ] Instruksi "selalu test sebelum commit" di CLAUDE.md
  > Salah. Instruksi tidak menjamin.
- [ ] PostToolUse pada `git commit`
  > Salah. Setelah commit, sudah terlambat untuk mencegahnya.

### Soal 4
Hook PostToolUse dengan matcher `Edit|Write` cocok untuk apa?

- [ ] Memblokir edit sebelum terjadi
  > Salah. Memblokir sebelum aksi adalah tugas PreToolUse.
- [ ] Menyuntikkan konteks tambahan setiap kali pengguna mengirim prompt baru
  > Salah. Itu tugas UserPromptSubmit.
- [ ] Menyimpan state penting sebelum riwayat sesi diringkas otomatis
  > Salah. Itu tugas PreCompact.
- [x] Menjalankan linter atau formatter setiap kali file diubah
  > Benar. Hook berjalan otomatis setelah setiap edit.

### Soal 5
Hook yang harus berlaku untuk seluruh tim sebaiknya ditaruh di mana?

- [x] `.claude/settings.json` project yang di-commit
  > Benar. Semua orang yang clone repository mendapatkannya.
- [ ] `~/.claude/settings.json` milik setiap developer di tim
  > Salah. Lokasi ini pribadi.
- [ ] CLAUDE.md project
  > Salah. CLAUDE.md berisi instruksi, bukan konfigurasi hook.
- [ ] `.mcp.json` di root project, bersama konfigurasi server
  > Salah. File ini untuk server MCP.

## Let's Keep Learning

CLAUDE.md untuk panduan, hook untuk jaminan. Berikutnya, topik Plan Mode vs langsung membahas kapan Claude sebaiknya merencanakan dulu sebelum mengubah kode.
