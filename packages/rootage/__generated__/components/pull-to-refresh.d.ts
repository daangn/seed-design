declare const artifact: {
  "kind": "ComponentSpec";
  "metadata": {
    "id": "pull-to-refresh";
    "name": "Pull To Refresh";
  };
  "data": {
    "id": "pull-to-refresh";
    "name": "Pull To Refresh";
    "schema": {
      "slots": {
        "root": {
          "properties": {
            "threshold": {
              "type": "dimension";
              "description": "이 거리에 닿은 뒤 손을 떼면 새로고침을 시작합니다.";
            };
            "cancelThreshold": {
              "type": "dimension";
              "description": "threshold에 닿은 뒤 콘텐츠가 내려간 거리가 이 값보다 작아지면, 손을 떼도 새로고침을 시작하지 않습니다.";
            };
            "readyHaptic": {
              "type": "haptic";
              "description": "threshold에 닿을 때 재생하는 햅틱입니다.";
            };
            "refreshingDisplacement": {
              "type": "dimension";
              "description": "새로고침하는 동안 콘텐츠가 내려가 있는 거리입니다.";
            };
            "minRefreshingDuration": {
              "type": "duration";
              "description": "새로고침을 시작한 뒤 indicator를 유지하는 최소 시간입니다. 새로고침이 더 빨리 끝나도 이 시간 동안 유지합니다.";
            };
            "exitDelay": {
              "type": "duration";
              "description": "indicator가 사라지기 시작한 뒤 콘텐츠가 올라가기 시작할 때까지의 시간입니다.";
            };
            "springDuration": {
              "type": "duration";
              "description": "콘텐츠가 refreshingDisplacement로 이동하거나 원래 위치로 돌아갈 때 사용하는 스프링의 주기입니다. 감쇠가 없을 때 한 번 진동하는 데에 걸리는 시간이며, 움직임이 멈출 때까지의 시간이 아닙니다.";
            };
            "springDampingRatio": {
              "type": "number";
              "description": "값이 작을수록 더 많이 출렁이고, 1이면 출렁이지 않습니다.";
            };
          };
          "description": "이름에 threshold나 displacement가 들어간 값은 손가락이 움직인 거리가 아니라 콘텐츠가 내려간 거리입니다.";
        };
        "indicator": {
          "properties": {
            "enterStartDisplacement": {
              "type": "dimension";
              "description": "indicator가 나타나기 시작하는 거리입니다.";
            };
            "enterOpacityEndDisplacement": {
              "type": "dimension";
              "description": "indicator가 완전히 불투명해지는 거리입니다.";
            };
            "enterScale": {
              "type": "number";
              "description": "enterStartDisplacement일 때의 크기입니다. threshold까지 당긴 만큼 커져서 1이 됩니다.";
            };
            "enterOpacity": {
              "type": "number";
            };
            "readySpringDuration": {
              "type": "duration";
              "description": "readyScale까지 커졌다가 1로 돌아오는 스프링의 주기(springDuration 참고)입니다. 크기 1에서 출발하며, 최대 크기가 readyScale이 되도록 초기 속도를 정합니다.";
            };
            "readySpringDampingRatio": {
              "type": "number";
            };
            "readyScale": {
              "type": "number";
              "description": "threshold에 닿을 때 indicator가 커졌다가 1로 돌아오는 모션의 최대 크기입니다. readyHaptic과 동시에 시작하고, 도중에 손을 떼도 끝까지 재생합니다.";
            };
            "exitDuration": {
              "type": "duration";
            };
            "exitTimingFunction": {
              "type": "cubicBezier";
            };
            "exitScale": {
              "type": "number";
            };
            "exitOpacity": {
              "type": "number";
            };
            "exitOffsetY": {
              "type": "dimension";
              "description": "사라지는 동안 세로로 이동하는 거리입니다. 음수이면 위로 이동합니다.";
            };
          };
          "description": "콘텐츠가 refreshingDisplacement만큼 내려갔을 때 생기는 공간의 세로 가운데에 놓입니다. 당기는 동안 indicator의 위치는 바뀌지 않고 콘텐츠만 내려갑니다.";
        };
        "progressCircle": {
          "properties": {
            "trackColor": {
              "type": "color";
              "description": "당기는 동안에는 표시되지 않습니다.";
            };
            "rangeColor": {
              "type": "color";
            };
            "size": {
              "type": "dimension";
            };
            "thickness": {
              "type": "dimension";
            };
          };
          "description": "enterStartDisplacement부터 threshold까지 당긴 만큼 채워지고, 새로고침하는 동안 회전합니다. 회전 모션은 Progress Circle의 indeterminate=true를 따릅니다.";
        };
      };
      "variants": {};
    };
    "definitions": readonly [
      {
        "variants": {};
        "definitions": readonly [
          {
            "states": readonly [
              "enabled",
            ];
            "slots": {
              "root": {
                "threshold": {
                  "type": "dimension";
                  "value": {
                    "value": 80;
                    "unit": "px";
                  };
                };
                "cancelThreshold": {
                  "type": "dimension";
                  "value": {
                    "value": 72;
                    "unit": "px";
                  };
                };
                "readyHaptic": {
                  "type": "haptic";
                  "value": "$haptic.primitive.regular-medium";
                };
                "refreshingDisplacement": {
                  "type": "dimension";
                  "value": "$dimension.x16";
                };
                "minRefreshingDuration": {
                  "type": "duration";
                  "value": {
                    "value": 600;
                    "unit": "ms";
                  };
                };
                "exitDelay": {
                  "type": "duration";
                  "value": {
                    "value": 120;
                    "unit": "ms";
                  };
                };
                "springDuration": {
                  "type": "duration";
                  "value": {
                    "value": 380;
                    "unit": "ms";
                  };
                };
                "springDampingRatio": {
                  "type": "number";
                  "value": 1;
                };
              };
              "indicator": {
                "enterStartDisplacement": {
                  "type": "dimension";
                  "value": "$dimension.x10";
                };
                "enterOpacityEndDisplacement": {
                  "type": "dimension";
                  "value": "$dimension.x14";
                };
                "enterScale": {
                  "type": "number";
                  "value": 0.82;
                };
                "enterOpacity": {
                  "type": "number";
                  "value": 0;
                };
                "readySpringDuration": {
                  "type": "duration";
                  "value": {
                    "value": 170;
                    "unit": "ms";
                  };
                };
                "readySpringDampingRatio": {
                  "type": "number";
                  "value": 0.5;
                };
                "readyScale": {
                  "type": "number";
                  "value": 1.08;
                };
                "exitDuration": {
                  "type": "duration";
                  "value": {
                    "value": 380;
                    "unit": "ms";
                  };
                };
                "exitTimingFunction": {
                  "type": "cubicBezier";
                  "value": readonly [
                    0.65,
                    0,
                    0.35,
                    1,
                  ];
                };
                "exitScale": {
                  "type": "number";
                  "value": 0.5;
                };
                "exitOpacity": {
                  "type": "number";
                  "value": 0;
                };
                "exitOffsetY": {
                  "type": "dimension";
                  "value": {
                    "value": -26;
                    "unit": "px";
                  };
                };
              };
              "progressCircle": {
                "trackColor": {
                  "type": "color";
                  "value": "$color.palette.gray-alpha-300";
                };
                "rangeColor": {
                  "type": "color";
                  "value": "$color.palette.gray-900";
                };
                "size": {
                  "type": "dimension";
                  "value": "$dimension.x6";
                };
                "thickness": {
                  "type": "dimension";
                  "value": {
                    "value": 3;
                    "unit": "px";
                  };
                };
              };
            };
          },
        ];
      },
    ];
  };
};
export default artifact;
