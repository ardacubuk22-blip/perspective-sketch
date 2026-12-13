import assert from 'node:assert/strict';
import { recommendPractice } from '../learning/adaptive-engine.mjs';
const base={"mode":"adult","consent":true,"lessonId":"room","previousLessonId":"road","nextLessonId":"stairs"};
const cases=[
  [
    "adult opt-in required",
    {
      "consent": false
    },
    "none",
    "not-enabled"
  ],
  [
    "kids excluded",
    {
      "mode": "kid"
    },
    "none",
    "not-enabled"
  ],
  [
    "explicit free choice",
    {
      "choice": "studio"
    },
    "studio",
    "free-choice"
  ],
  [
    "unknown lesson",
    {
      "lessonId": "x"
    },
    "none",
    "unsupported-lesson"
  ],
  [
    "completion is not evidence",
    {
      "evidence": [
        {
          "lessonId": "room",
          "completed": true
        }
      ]
    },
    "repeat",
    "no-valid-evidence"
  ],
  [
    "invalid numbers",
    {
      "evidence": [
        {
          "attemptId": "a",
          "lessonId": "room",
          "source": "verified-exercise-v1",
          "kind": "independent",
          "assisted": false,
          "completed": true,
          "coverage": null,
          "offTarget": 0.1
        },
        {
          "attemptId": "b",
          "lessonId": "room",
          "source": "verified-exercise-v1",
          "kind": "independent",
          "assisted": false,
          "completed": true,
          "coverage": 0.9,
          "offTarget": -0.1
        }
      ]
    },
    "repeat",
    "no-valid-evidence"
  ],
  [
    "one check",
    {
      "evidence": [
        {
          "attemptId": "a",
          "lessonId": "room",
          "source": "verified-exercise-v1",
          "kind": "independent",
          "assisted": false,
          "completed": true,
          "coverage": 0.9,
          "offTarget": 0.1
        }
      ]
    },
    "repeat",
    "confirm-with-another-check"
  ],
  [
    "two independent",
    {
      "evidence": [
        {
          "attemptId": "a",
          "lessonId": "room",
          "source": "verified-exercise-v1",
          "kind": "independent",
          "assisted": false,
          "completed": true,
          "coverage": 0.9,
          "offTarget": 0.1
        },
        {
          "attemptId": "b",
          "lessonId": "room",
          "source": "verified-exercise-v1",
          "kind": "independent",
          "assisted": false,
          "completed": true,
          "coverage": 0.9,
          "offTarget": 0.1
        }
      ]
    },
    "next",
    "two-independent-checks"
  ],
  [
    "duplicate attempts",
    {
      "evidence": [
        {
          "attemptId": "a",
          "lessonId": "room",
          "source": "verified-exercise-v1",
          "kind": "independent",
          "assisted": false,
          "completed": true,
          "coverage": 0.9,
          "offTarget": 0.1
        },
        {
          "attemptId": "a",
          "lessonId": "room",
          "source": "verified-exercise-v1",
          "kind": "independent",
          "assisted": false,
          "completed": true,
          "coverage": 0.9,
          "offTarget": 0.1
        }
      ]
    },
    "repeat",
    "confirm-with-another-check"
  ],
  [
    "guided cannot advance",
    {
      "evidence": [
        {
          "attemptId": "a",
          "lessonId": "room",
          "source": "verified-exercise-v1",
          "kind": "guided",
          "assisted": false,
          "completed": true,
          "coverage": 0.9,
          "offTarget": 0.1
        },
        {
          "attemptId": "b",
          "lessonId": "room",
          "source": "verified-exercise-v1",
          "kind": "guided",
          "assisted": false,
          "completed": true,
          "coverage": 0.9,
          "offTarget": 0.1
        }
      ]
    },
    "repeat",
    "try-without-guide"
  ],
  [
    "assisted cannot advance",
    {
      "evidence": [
        {
          "attemptId": "a",
          "lessonId": "room",
          "source": "verified-exercise-v1",
          "kind": "independent",
          "assisted": true,
          "completed": true,
          "coverage": 0.9,
          "offTarget": 0.1
        },
        {
          "attemptId": "b",
          "lessonId": "room",
          "source": "verified-exercise-v1",
          "kind": "independent",
          "assisted": true,
          "completed": true,
          "coverage": 0.9,
          "offTarget": 0.1
        }
      ]
    },
    "repeat",
    "try-without-guide"
  ],
  [
    "two difficult attempts",
    {
      "evidence": [
        {
          "attemptId": "a",
          "lessonId": "room",
          "source": "verified-exercise-v1",
          "kind": "independent",
          "assisted": false,
          "completed": true,
          "coverage": 0.4,
          "offTarget": 0.1
        },
        {
          "attemptId": "b",
          "lessonId": "room",
          "source": "verified-exercise-v1",
          "kind": "independent",
          "assisted": false,
          "completed": true,
          "coverage": 0.9,
          "offTarget": 0.6
        }
      ]
    },
    "easier",
    "two-difficult-attempts"
  ],
  [
    "no prior option",
    {
      "previousLessonId": null,
      "evidence": [
        {
          "attemptId": "a",
          "lessonId": "room",
          "source": "verified-exercise-v1",
          "kind": "independent",
          "assisted": false,
          "completed": true,
          "coverage": 0.4,
          "offTarget": 0.1
        },
        {
          "attemptId": "b",
          "lessonId": "room",
          "source": "verified-exercise-v1",
          "kind": "independent",
          "assisted": false,
          "completed": true,
          "coverage": 0.4,
          "offTarget": 0.1
        }
      ]
    },
    "repeat",
    "two-difficult-attempts"
  ],
  [
    "no next option",
    {
      "nextLessonId": null,
      "evidence": [
        {
          "attemptId": "a",
          "lessonId": "room",
          "source": "verified-exercise-v1",
          "kind": "independent",
          "assisted": false,
          "completed": true,
          "coverage": 0.9,
          "offTarget": 0.1
        },
        {
          "attemptId": "b",
          "lessonId": "room",
          "source": "verified-exercise-v1",
          "kind": "independent",
          "assisted": false,
          "completed": true,
          "coverage": 0.9,
          "offTarget": 0.1
        }
      ]
    },
    "studio",
    "two-independent-checks"
  ],
  [
    "new failure overrides earlier success",
    {
      "evidence": [
        {
          "attemptId": "a",
          "lessonId": "room",
          "source": "verified-exercise-v1",
          "kind": "independent",
          "assisted": false,
          "completed": true,
          "coverage": 0.9,
          "offTarget": 0.1
        },
        {
          "attemptId": "b",
          "lessonId": "room",
          "source": "verified-exercise-v1",
          "kind": "independent",
          "assisted": false,
          "completed": true,
          "coverage": 0.9,
          "offTarget": 0.1
        },
        {
          "attemptId": "c",
          "lessonId": "room",
          "source": "verified-exercise-v1",
          "kind": "independent",
          "assisted": false,
          "completed": true,
          "coverage": 0.4,
          "offTarget": 0.1
        }
      ]
    },
    "repeat",
    "try-again"
  ],
  [
    "unrelated lessons ignored",
    {
      "evidence": [
        {
          "attemptId": "a",
          "lessonId": "road",
          "source": "verified-exercise-v1",
          "kind": "independent",
          "assisted": false,
          "completed": true,
          "coverage": 0.9,
          "offTarget": 0.1
        },
        {
          "attemptId": "b",
          "lessonId": "room",
          "source": "verified-exercise-v1",
          "kind": "independent",
          "assisted": false,
          "completed": true,
          "coverage": 0.9,
          "offTarget": 0.1
        }
      ]
    },
    "repeat",
    "confirm-with-another-check"
  ],
  [
    "incomplete ignored",
    {
      "evidence": [
        {
          "attemptId": "a",
          "lessonId": "room",
          "source": "verified-exercise-v1",
          "kind": "independent",
          "assisted": false,
          "completed": false,
          "coverage": 0.9,
          "offTarget": 0.1
        },
        {
          "attemptId": "b",
          "lessonId": "room",
          "source": "verified-exercise-v1",
          "kind": "independent",
          "assisted": false,
          "completed": true,
          "coverage": 0.9,
          "offTarget": 0.1
        }
      ]
    },
    "repeat",
    "confirm-with-another-check"
  ],
  [
    "unknown source ignored",
    {
      "evidence": [
        {
          "attemptId": "a",
          "lessonId": "room",
          "source": "paper",
          "kind": "independent",
          "assisted": false,
          "completed": true,
          "coverage": 0.9,
          "offTarget": 0.1
        },
        {
          "attemptId": "b",
          "lessonId": "room",
          "source": "legacy-score",
          "kind": "independent",
          "assisted": false,
          "completed": true,
          "coverage": 0.9,
          "offTarget": 0.1
        }
      ]
    },
    "repeat",
    "no-valid-evidence"
  ],
  [
    "invalid ids ignored",
    {
      "evidence": [
        {
          "attemptId": "",
          "lessonId": "room",
          "source": "verified-exercise-v1",
          "kind": "independent",
          "assisted": false,
          "completed": true,
          "coverage": 0.9,
          "offTarget": 0.1
        },
        {
          "attemptId": "a b",
          "lessonId": "room",
          "source": "verified-exercise-v1",
          "kind": "independent",
          "assisted": false,
          "completed": true,
          "coverage": 0.9,
          "offTarget": 0.1
        }
      ]
    },
    "repeat",
    "no-valid-evidence"
  ],
  [
    "same next blocked",
    {
      "nextLessonId": "room",
      "evidence": [
        {
          "attemptId": "a",
          "lessonId": "room",
          "source": "verified-exercise-v1",
          "kind": "independent",
          "assisted": false,
          "completed": true,
          "coverage": 0.9,
          "offTarget": 0.1
        },
        {
          "attemptId": "b",
          "lessonId": "room",
          "source": "verified-exercise-v1",
          "kind": "independent",
          "assisted": false,
          "completed": true,
          "coverage": 0.9,
          "offTarget": 0.1
        }
      ]
    },
    "studio",
    "two-independent-checks"
  ]
];
for(const [name,extra,action,reason] of cases){const v=recommendPractice({...base,...extra});assert.equal(v.action,action,name);assert.equal(v.reason,reason,name);assert.ok(v.lessonId===null||typeof v.lessonId==='string',name);}
const frozen=Object.freeze({...base,evidence:Object.freeze([Object.freeze({attemptId:'one',lessonId:'room',source:'verified-exercise-v1',kind:'independent',assisted:false,completed:true,coverage:0.9,offTarget:0.1})])});
assert.deepEqual(recommendPractice(frozen),recommendPractice(frozen));
assert.equal(recommendPractice(null).action,'none');
console.log('Adaptive policy: '+(cases.length+2)+' checks passed');
