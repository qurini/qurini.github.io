// Public identities of the official research assets reviewed for these annotations.
// Hashes describe decoded response bytes, except CCPO's normalized four-model case.
// Review the scientific labels before updating a fingerprint. No media is bundled here.
export const REVIEWED_ASSETS = {
  "schemaVersion": 1,
  "reviewedAt": "2026-12-04",
  "ccpo": {
    "url": "https://agent-ccpo.github.io/static/js/figure-data.js?v=20261019a",
    "caseKey": "game42",
    "task": "Move toilet paper from the cabinet to its hanger.",
    "models": [
      "GiGPO",
      "HGPO",
      "G2PO",
      "CCPO"
    ],
    "rowCounts": {
      "GiGPO": 50,
      "HGPO": 50,
      "G2PO": 50,
      "CCPO": 7
    },
    "kinds": [
      "other",
      "goal",
      "invalid",
      "action",
      "target"
    ],
    "locations": [
      "ct1",
      "to1",
      "tph1",
      "th1",
      "bb1",
      "sb1",
      "ca2",
      "",
      "ca1"
    ],
    "normalization": "JSON.stringify of the four model arrays in the listed model order",
    "sha256": "6844906b3c6e8616488dc6f8377d0b58fb925b9438ed9db421974a55aeca175e"
  },
  "omnicad": {
    "url": "https://www.omnieda.com/omnicad/public/media/qualitative_3d/models/case-01_ground_truth.glb",
    "bytes": 599344,
    "sha256": "7a798934a6af402f9f4aa7da5ee16ae781e460c1f2c3791855100099096c4448",
    "gltfVersion": 2,
    "libraryShapes": 7,
    "instances": [
      {
        "node": "c00001",
        "mesh": "c00001_lib00001",
        "primitives": 1
      },
      {
        "node": "c00002",
        "mesh": "c00002_lib00002",
        "primitives": 1
      },
      {
        "node": "c00003",
        "mesh": "c00003_lib00003",
        "primitives": 1
      },
      {
        "node": "c00004",
        "mesh": "c00004_lib00002",
        "primitives": 1
      },
      {
        "node": "c00005",
        "mesh": "c00005_lib00004",
        "primitives": 1
      },
      {
        "node": "c00006",
        "mesh": "c00006_lib00005",
        "primitives": 1
      },
      {
        "node": "c00007",
        "mesh": "c00007_lib00002",
        "primitives": 1
      },
      {
        "node": "c00008",
        "mesh": "c00008_lib00006",
        "primitives": 1
      },
      {
        "node": "c00009",
        "mesh": "c00009_lib00007",
        "primitives": 1
      },
      {
        "node": "c00010",
        "mesh": "c00010_lib00005",
        "primitives": 1
      }
    ]
  },
  "viewnext": {
    "key": "cow",
    "name": "Cow in pasture",
    "points": 150000,
    "inputs": 1,
    "displayedOutputs": 32,
    "totalOutputs": 96,
    "manifest": {
      "url": "https://phai-lab.github.io/ViewNext/mv/cow/scene.json",
      "bytes": 7230,
      "sha256": "4e16a09aff67528c1a646c819dca7d858921d6cf332789c1b1fabf7eed924645"
    },
    "positions": {
      "url": "https://phai-lab.github.io/ViewNext/mv/cow/pts.bin",
      "bytes": 900000,
      "sha256": "c8606ff305453f46b3705a20237292f531d715eaa86227a8110b886fffb554fd"
    },
    "colors": {
      "url": "https://phai-lab.github.io/ViewNext/mv/cow/col.bin",
      "bytes": 450000,
      "sha256": "743d8ac47cd7d3c2bd5dd9801ae91ea816dadfd7c1819dd3d83f210f9a526864"
    }
  }
};
