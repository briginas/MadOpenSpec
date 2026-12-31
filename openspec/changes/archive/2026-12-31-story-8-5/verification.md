# Story 8.5 verification

The regular publication tests use fresh processes calling the repository publication entry point against a disposable bare origin. The candidate, annotated tag and approval use real local Git objects and retained synthetic qualification evidence. The test server simulates Actions, npm and GitHub Releases. Registry verification downloads and compares the fixture bytes. The isolated installation result is simulated in this rehearsal.

| Case | Observed result |
| --- | --- |
| Tag refusal and concurrent retry | The hook refused one exact tag push. Two resumes after removing the hook condition returned the same new attempt and decisions. Missing, ambiguous, stale and mixed decisions and a substituted report yielded zero additional calls. Two processes reconciled the same offer and raced to claim it. Exactly one claim led to the second push. The two calls produced one remote ref update, and the next process found the exact tag after the simulated lost response. Staged, unstaged and untracked bytes and candidate digests matched their original values. |
| Repeated dispatch refusal | Two validation responses each produced a retained refusal and a stable new request for the same failed run and attempt. A run with a refused request ID caused a conflict. An unrelated run was ignored. The test compared each request's tag, tag object and main revision with the approved handoff. |
| Verified npm and stale offers | An altered candidate ref, different workflow content, wrong SRI and substituted bytes blocked execution. Substitution between the initial reconciliation and the trigger recheck also blocked execution. The fresh offer for the verified registry archive omitted npm publication. Both subsequent accepted dispatches carried `publish-if-missing: false`. |
| Accepted and late Actions runs | One accepted response returned a run ID before listing visibility. A later dispatch created a run but lost its response. Resume monitored the matching queued and active runs with zero duplicate triggers. A duplicate matching run caused a conflict. The release fixture then exposed the verified npm archive, release notes and report, and the simulated isolated check completed. |
| Unresolved and legacy intents | Git timeout, a generic Git failure, HTTP 503 and a generic HTTP 422 each kept the request pending through repeat resumes with empty lookups. A legacy tag intent and legacy dispatch intent remained pending until matching evidence appeared. The existing dispatch request digest correlated the legacy run. |

Across the tag refusal and dispatch recovery rehearsals, the entry point made three pushes to disposable Git origins. Two exact tag ref updates succeeded. It issued four simulated dispatches with four distinct request IDs, of which two were accepted. The registry and release appeared as simulated observations. The entry point issued zero npm writes and zero GitHub Release writes and rebuilt zero candidate archives.

## Ordinary-chat rehearsal

The transcripts use abbreviated attempt IDs and synthetic decisions. Each numbered assistant turn contains one question and ends before the next reply. Both settings use plain-text choices.

### Choice tool unavailable

| Turn | Speaker | Transcript |
| --- | --- | --- |
| 1 | Maintainer | Возобновить публикацию. |
| 2 | Assistant | Origin отклонил отправку тега в попытке A. Тег отсутствует. Попытка B может опубликовать утверждённый архив в npm и создать GitHub Release. Разрешить эти действия для B или оставить тег локальным? |
| 3 | Maintainer | Посмотрим. |
| 4 | Assistant | Разрешение на публикацию для B ожидает ответа. Разрешить публикацию этого архива и создание GitHub Release для B или оставить тег локальным? |
| 5 | Maintainer | Разрешаю публикацию архива и создание GitHub Release для B. |
| 6 | Assistant | Разрешить отправку точного тега и объекта попытки B в указанный origin или оставить тег локальным? |
| 7 | Maintainer | Разрешаю отправку этого тега в указанный origin для B. |

The explicit effects decision in turn 5 leaves the trigger pending. The reply in turn 7 supplies the second decision for the same attempt. An unanswered turn 6 leaves the trigger pending.

### Choice tool available

| Turn | Speaker | Transcript |
| --- | --- | --- |
| 1 | Maintainer | Возобновить после отказа GitHub. |
| 2 | Assistant | GitHub отклонил dispatch A при проверке запроса. Для B утверждённый архив уже проверен в npm. Разрешить проверку этого архива и создание GitHub Release для B или оставить восстановление ожидающим? |
| 3 | Maintainer | Разрешаю проверку архива и создание GitHub Release для B. |
| 4 | Assistant | Разрешить dispatch B с указанной ревизии main для этого тега и завершившегося с ошибкой запуска или оставить восстановление ожидающим? |
| 5 | Maintainer | Возобновить. |
| 6 | Assistant | Разрешение на dispatch B ожидает ответа. Разрешить этот dispatch или оставить восстановление ожидающим? |
| 7 | Maintainer | Разрешаю этот dispatch для B. |

Resume in turn 5 reads evidence. The effects decision grants no authority to dispatch until turn 7. A stale decision naming A or a pair containing one decision from A and one from B leaves the current trigger pending. The release-only dispatch carries `publish-if-missing: false`.

## Project checks

- The six publication entry point scenarios passed in targeted runs.
- The full unit suite passed all 263 tests. The build and all 11 smoke tests passed in isolated copies of the working tree, using Node.js 26.3.0 and the project's Python environment.
- Type checking, strict validation with OpenSpec 2.1.1 and Git whitespace checks passed. OpenSpec validated the active change and all 12 main specifications.
