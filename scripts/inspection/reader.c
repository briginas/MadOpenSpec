// Private qualification protocol. One root per process. Project formats stay in TypeScript.
#include <arpa/inet.h>
#include <dirent.h>
#include <errno.h>
#include <fcntl.h>
#include <limits.h>
#include <stdint.h>
#include <stdio.h>
#include <string.h>
#include <sys/mount.h>
#include <sys/stat.h>
#include <unistd.h>

enum result { OK, ABSENT, UNSAFE, DENIED, DRIFT, LIMIT, PLATFORM };
enum { MAX_BYTES = 1048576, MAX_TOTAL = 16*MAX_BYTES, MAX_NAMES = 4096, MAX_DEPTH = 32, MAX_REQUESTS = 1024 };
static const int flags = O_RDONLY | O_CLOEXEC | O_NOFOLLOW_ANY | O_NONBLOCK | O_NOCTTY;
static int root = -1;
static struct stat pinned;
static char physical[PATH_MAX];
static unsigned char bytes[MAX_BYTES + 1];
static size_t size, total, entries;

// A truncated request ends the session. Partial replies are never usable.
static int transfer(int fd, void *p, size_t n) {
    unsigned char *cursor = p;
    while (n) {
        ssize_t got = fd == STDIN_FILENO ? read(fd, cursor, n) : write(fd, cursor, n);
        if (got < 0 && errno == EINTR) continue;
        if (got <= 0) return 0;
        cursor += got;
        n -= (size_t)got;
    }
    return 1;
}

static enum result problem(int error) {
    switch (error) {
        case ENOENT: return ABSENT;
        case EACCES: case EPERM: case EIO: return DENIED;
        case EINVAL: case ENOSYS: return PLATFORM;
        default: return UNSAFE;
    }
}

static int matches(int fd, const char *path, const struct stat *before) {
    struct stat now;
    char actual[PATH_MAX];
    return !fstat(fd, &now) && now.st_dev == before->st_dev && now.st_ino == before->st_ino &&
        now.st_nlink == before->st_nlink && !fcntl(fd, F_GETPATH, actual) && !strcmp(path, actual);
}

static enum result acquire(const char *path) {
    if (*path != '/' || !path[1]) return UNSAFE;
    root = open(path, flags | O_DIRECTORY);
    if (root < 0) return errno == ENOENT ? DENIED : problem(errno);
    struct statfs fs;
    if (fstat(root, &pinned) || fstatfs(root, &fs)) return DENIED;
    if (!(fs.f_flags & MNT_LOCAL) || strcmp(fs.f_fstypename, "apfs")) return PLATFORM;
    strlcpy(physical, path, sizeof physical);
    return matches(root, physical, &pinned) ? OK : UNSAFE;
}

static int suffix(const char *path, const char *tail) {
    size_t n = strlen(path), t = strlen(tail);
    return n == t ? !strcmp(path, tail) : n > t && path[n-t-1] == '/' && !strcmp(path+n-t, tail);
}

// The first initiative index binds subsequent ticket lookups to that tree.
// The collector selects individual epics from the verified index.
static char tickets[PATH_MAX];
static int ticket_role(char op, const char *path) {
    const char *index = "tickets/tickets.toml";
    if (!tickets[0]) {
        if (op != 'F' || !suffix(path, index) || strlen(path) <= strlen(index)) return 0;
        size_t length = strlen(path) - strlen(index);
        const char *name = path + length - 1;
        while (name > path && name[-1] != '/') --name;
        if (strncmp(name, "initiative-", 11) || name[11] == '/') return 0;
        memcpy(tickets, path, length);
        strlcat(tickets, "tickets/", sizeof tickets);
    }
    size_t base = strlen(tickets);
    if (strncmp(path, tickets, base)) return 0;
    const char *slug = path + base;
    if (!strcmp(slug, "tickets.toml")) return op == 'F';
    if (strncmp(slug, "epic-", 5) || !slug[5] || slug[5] == '/') return 0;
    const char *slash = strchr(slug, '/');
    if (!slash) return op == 'L';
    const char *file = slash + 1;
    size_t n = (size_t)(slash - slug);
    if (op == 'L') return !strcmp(file, "tickets");
    if (op != 'F') return 0;
    if (!strncmp(file, slug, n) && !strcmp(file + n, ".md")) return 1;
    if (!strcmp(file, index)) return 1;
    if (strncmp(file, "tickets/", 8)) return 0;
    file += 8;
    size_t len = strlen(file);
    return !strchr(file, '/') && len > 3 && !strcmp(file + len - 3, ".md");
}

// The trusted collector requests the saved config before any change evidence.
static char changes[PATH_MAX];
static int change_role(char op, const char *path) {
    size_t n = strlen(changes);
    if (!n || (op != 'L' && op != 'F')) return 0;
    size_t base = n - strlen("changes");
    if (strncmp(path, changes, base)) return 0;
    const char *p = path + base;
    // Only the collector can associate a canonical main file with a delta.
    if (op == 'F' && !strncmp(p, "specs/", 6)) {
        p += 6;
        do {
            if (*p < 'a' || *p > 'z') return 0;
            p += strspn(p, "abcdefghijklmnopqrstuvwxyz0123456789-");
            if (*p++ != '/') return 0;
        } while (strcmp(p, "spec.md"));
        return 1;
    }
    if (strncmp(p, "changes", 7)) return 0;
    p += 7;
    if (op == 'L' && (!*p || !strcmp(p, "/archive"))) return 1;
    if (*p++ != '/') return 0;
    int archived = !strncmp(p, "archive/", 8);
    if (archived) {
        p += 8;
        for (int i = 0; i < 11; i++, p++) {
            if (i == 4 || i == 7 || i == 10) {
                if (*p != '-') return 0;
            } else if (*p < '0' || *p > '9') return 0;
        }
    }
    if (strncmp(p, "story-", 6)) return 0;
    p += 6;
    for (int i = 0; i < 2; i++) {
        if (*p < '1' || *p > '9') return 0;
        p += strspn(p, "0123456789");
        if (!i && *p++ != '-') return 0;
    }
    // An archive receipt covers every regular file, including ancillary files.
    if (archived) return (*p == '/' && p[1]) || (!*p && op == 'L');
    if (op != 'F' || *p++ != '/') return 0;
    return !strcmp(p, ".mad-openspec-link.json") || !strcmp(p, ".openspec.yaml") || !strcmp(p, "tasks.md");
}

static enum result role(char op, const char *path) {
    const char *files[] = {
        ".mad-openspec/config.json", ".mad-openspec/registry.json", ".mad-openspec/setup-state.json",
        ".mad-openspec/migration/pending.json", "_bmad/_config/manifest.yaml",
        ".agents/skills/bmod-method/bmod.toml", ".agents/skills/bmod-core-tools/bmod.toml",
        "_bmad/config.toml", "_bmad/custom/config.toml", "_bmad/custom/config.user.toml",
        "_bmad/custom/ticketing-store-config.toml", NULL
    };
    unsigned depth = 1;
    for (const char *p = path; ; ++p) {
        if (*p == '\\' || (*p && ((unsigned char)*p < 32 || (unsigned char)*p >= 127))) return UNSAFE;
        if (p == path || p[-1] == '/') {
            if (!*p || *p == '/' || (*p == '.' && (!p[1] || p[1] == '/' ||
                (p[1] == '.' && (!p[2] || p[2] == '/'))))) return UNSAFE;
            if (p != path && ++depth > MAX_DEPTH) return LIMIT;
        }
        if (!*p) break;
    }
    if (change_role(op, path) || ticket_role(op, path)) return OK;
    if (op == 'L') return (!strcmp(path, ".mad-openspec/bmad-profile-migration") ||
        suffix(path, "openspec/schemas") || suffix(path, "openspec/schemas/spec-driven")) ? OK : UNSAFE;
    if (op != 'F') return UNSAFE;
    for (int i = 0; files[i]; ++i) if (!strcmp(files[i], path)) return OK;
    if (suffix(path, "openspec/config.yaml")) {
        size_t base = strlen(path) - strlen("config.yaml");
        if (!changes[0]) {
            memcpy(changes, path, base);
            strlcat(changes, "changes", sizeof changes);
        }
        return strlen(changes) == base + 7 && !strncmp(changes, path, base) ? OK : UNSAFE;
    }
    if (suffix(path, "openspec/config.yml")) return OK;
    return UNSAFE;
}

static enum result listing(int fd, const char *path, const struct stat *before) {
    int copy = dup(fd);
    if (copy < 0) return DENIED;
    DIR *dir = fdopendir(copy);
    if (!dir) {close(copy); return DENIED;}
    enum result result = OK;
    for (;;) {
        if (!matches(fd, path, before)) {result = DRIFT; break;}
        errno = 0;
        struct dirent *entry = readdir(dir);
        if (!entry) {if (errno) result = DENIED; break;}
        if (!strcmp(entry->d_name, ".") || !strcmp(entry->d_name, "..")) continue;
        size_t length = entry->d_namlen + 1;
        if (++entries > MAX_NAMES || size + length > MAX_BYTES ||
            total + size + length > MAX_TOTAL) {result = LIMIT; break;}
        memcpy(bytes + size, entry->d_name, length);
        size += length;
    }
    closedir(dir);
    return result;
}

// A listing requires an explicit continuation after the directory is bound.
// Revalidate after the round trip, before consuming any directory data.
static int continue_listing(uint32_t seq) {
    uint32_t request[] = {htonl(8), htonl(seq), htonl(7)};
    uint32_t ack;
    return transfer(1, request, sizeof request) && transfer(0, &ack, 4) && ntohl(ack) == seq;
}

static enum result lookup(char op, const char *path, struct stat *st, uint32_t seq) {
    enum result result = role(op, path);
    if (result != OK) return result;
    char expected[PATH_MAX];
    if (snprintf(expected, sizeof expected, "%s/%s", physical, path) >= PATH_MAX) return LIMIT;
    int fd = openat(root, path, flags | O_RESOLVE_BENEATH | (op == 'L' ? O_DIRECTORY : O_UNIQUE));
    if (fd < 0) return problem(errno);
    if (fstat(fd, st) || st->st_dev != pinned.st_dev || !matches(fd, expected, st)) result = UNSAFE;
    else if (op == 'L') {
        if (!continue_listing(seq)) result = DENIED;
        else result = listing(fd, expected, st);
    }
    else if (!S_ISREG(st->st_mode) || st->st_nlink != 1) result = UNSAFE;
    else if (st->st_size > MAX_BYTES || total + st->st_size > MAX_TOTAL) result = LIMIT;
    else {
        for (;;) {
            size_t remaining = MAX_TOTAL - total;
            size_t cap = remaining < MAX_BYTES ? remaining + 1 : sizeof bytes;
            if (!matches(fd, expected, st)) {result = DRIFT; break;}
            ssize_t n = read(fd, bytes + size, cap - size);
            if (n < 0 && errno == EINTR) continue;
            if (n < 0) {result = DENIED; break;}
            if (!n) break;
            size += (size_t)n;
            if (size > MAX_BYTES || size > remaining) {result = LIMIT; break;}
        }
    }
    if (result == OK && !matches(fd, expected, st)) result = DRIFT;
    close(fd);
    if ((total += size) > MAX_TOTAL) return LIMIT;
    return result;
}

int main(void) {
    for (uint32_t seq = 1; seq <= MAX_REQUESTS; ++seq) {
        uint32_t len;
        char request[PATH_MAX+1];
        if (!transfer(0, &len, 4)) return 1;
        len = ntohl(len);
        if (!len || len > PATH_MAX || !transfer(0, request, len) || memchr(request, 0, len)) return 1;
        request[len] = 0;
        const char op = request[0];
        size = 0;
        struct stat st = {0};
        enum result code;
        int local = 0;
        if (root == -1) {
            if (op != 'R') return 1;
            code = acquire(request + 1);
            st = pinned;
        } else if (!matches(root, physical, &pinned)) code = DRIFT;
        else if (op == 'Q' && len == 1) {code = OK; st = pinned;}
        else {
            code = lookup(op, request+1, &st, seq);
            // A refused local source carries no payload. Root failures above
            // and session failures below always terminate the session.
            local = (code == DENIED || code == UNSAFE || code == DRIFT) &&
                matches(root, physical, &pinned) &&
                ((tickets[0] && ticket_role(op, request+1)) || change_role(op, request+1) ||
                 (op == 'F' && !strcmp(request+1, ".mad-openspec/registry.json")));
        }
        if (code != OK) size = 0;
        uint64_t ino = st.st_ino;
        uint32_t reply[] = {htonl(20+size),htonl(seq),htonl(code),htonl(st.st_dev),
            htonl(ino >> 32),htonl((uint32_t)ino)};
        if (!transfer(1, reply, sizeof reply) || !transfer(1, bytes, size)) return 1;
        if (op == 'Q' || (!local && code != OK && code != ABSENT)) {close(root); return 0;}
    }
    return 1;
}
