//! Whether the desktop widget shows and where it goes. Pure: monitors and sizes come in as values,
//! in physical pixels.

use serde::{Deserialize, Serialize};

/// Gap between the widget and the edges of the screen when it takes its default place.
const MARGIN: i32 = 24;
/// Part of the widget that must stay on a screen for a saved place to be kept; less than that
/// (a monitor unplugged, a resolution change) and it goes back to its default place.
const MIN_VISIBLE: i32 = 48;

/// What the user chose about the widget, kept in the store.
#[derive(Serialize, Deserialize, Clone, Copy, PartialEq, Eq, Debug)]
#[serde(rename_all = "camelCase", default)]
pub struct WidgetSettings {
    pub visible: bool,
    /// Where the user last dragged it; None until then.
    pub position: Option<Point>,
}

impl Default for WidgetSettings {
    fn default() -> Self {
        Self { visible: true, position: None }
    }
}

#[derive(Serialize, Deserialize, Clone, Copy, PartialEq, Eq, Debug)]
pub struct Point {
    pub x: i32,
    pub y: i32,
}

#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub struct Size {
    pub width: i32,
    pub height: i32,
}

/// A screen's work area (without the taskbar).
#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub struct Area {
    pub origin: Point,
    pub size: Size,
}

impl Area {
    /// How much of a box at `place` with `size` falls inside this area, along each axis.
    fn overlap(&self, place: Point, size: Size) -> (i32, i32) {
        let along = |start: i32, length: i32, area_start: i32, area_length: i32| {
            ((start + length).min(area_start + area_length) - start.max(area_start)).max(0)
        };
        (
            along(place.x, size.width, self.origin.x, self.size.width),
            along(place.y, size.height, self.origin.y, self.size.height),
        )
    }

    fn bottom_right(&self, size: Size) -> Point {
        Point {
            x: self.origin.x + self.size.width - size.width - MARGIN,
            y: self.origin.y + self.size.height - size.height - MARGIN,
        }
    }
}

/// The saved place while enough of the widget stays on some screen; otherwise the bottom-right
/// corner of the main screen (`areas[0]`). None only without any screen.
pub fn widget_position(saved: Option<Point>, size: Size, areas: &[Area]) -> Option<Point> {
    let visible = |place: Point| {
        areas.iter().any(|area| {
            let (width, height) = area.overlap(place, size);
            width >= MIN_VISIBLE.min(size.width) && height >= MIN_VISIBLE.min(size.height)
        })
    };
    saved.filter(|place| visible(*place)).or_else(|| areas.first().map(|area| area.bottom_right(size)))
}

#[cfg(test)]
mod tests {
    use super::*;

    const SIZE: Size = Size { width: 300, height: 150 };

    fn area(x: i32, y: i32, width: i32, height: i32) -> Area {
        Area { origin: Point { x, y }, size: Size { width, height } }
    }

    #[test]
    fn without_a_saved_place_it_goes_bottom_right() {
        let screen = area(0, 0, 1920, 1040);
        assert_eq!(widget_position(None, SIZE, &[screen]), Some(Point { x: 1596, y: 866 }));
    }

    #[test]
    fn keeps_a_saved_place_on_screen() {
        let place = Point { x: 40, y: 60 };
        assert_eq!(widget_position(Some(place), SIZE, &[area(0, 0, 1920, 1040)]), Some(place));
    }

    #[test]
    fn keeps_a_saved_place_on_a_second_screen() {
        let place = Point { x: 2000, y: 100 };
        let screens = [area(0, 0, 1920, 1040), area(1920, 0, 1920, 1040)];
        assert_eq!(widget_position(Some(place), SIZE, &screens), Some(place));
    }

    #[test]
    fn a_place_on_a_screen_now_gone_goes_back_to_the_default() {
        let place = Point { x: 2000, y: 100 };
        assert_eq!(widget_position(Some(place), SIZE, &[area(0, 0, 1920, 1040)]), Some(Point { x: 1596, y: 866 }));
    }

    #[test]
    fn a_place_barely_on_screen_goes_back_to_the_default() {
        let place = Point { x: 1900, y: 100 };
        assert_eq!(widget_position(Some(place), SIZE, &[area(0, 0, 1920, 1040)]), Some(Point { x: 1596, y: 866 }));
    }

    #[test]
    fn no_screens_no_place() {
        assert_eq!(widget_position(None, SIZE, &[]), None);
    }
}
