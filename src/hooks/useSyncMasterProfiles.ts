import { useEffect } from "react";


/** Dữ liệu và hàm cập nhật từ App mà nhóm hàm này cần. */
export type UseSyncMasterProfilesContext = Record<string, any>;

/**
 * Đồng bộ tên, CLB, ảnh... từ hồ sơ VĐV gốc sang VĐV trong giải đang mở
 * Tách ra từ App.tsx, giữ nguyên hành vi.
 */
export function useSyncMasterProfiles(ctx: UseSyncMasterProfilesContext) {
  const { avatarUrl, masterAthletes, setAthletes, setTeamAthletes } = ctx;

  // Synchronize basic metadata from master profiles to current active session athletes
  useEffect(() => {
    if (!masterAthletes || masterAthletes.length === 0) return;

    setAthletes((prevActive) => {
      let changed = false;
      const updated = prevActive.map((activeAth) => {
        const masterAth = masterAthletes.find((m) => m.id === activeAth.id);
        if (masterAth) {
          const nextName = masterAth.name || "";
          const nextTeam = masterAth.team || "";
          const nextGender = masterAth.gender || "";
          const nextAvatarUrl = masterAth.avatarUrl || "";
          const nextIdCard = masterAth.idCard || "";
          const nextDob = masterAth.dob || "";
          const nextHometown = masterAth.hometown || "";
          const nextProvince = masterAth.province || "";
          const nextCountry = masterAth.country || "";
          const nextCountryCode = masterAth.countryCode || "";
          const nextStatus = masterAth.status || "";
          const nextSlingName = masterAth.gearSlingName || "";
          const nextForkWidth = masterAth.gearForkWidth || "";
          const nextBandSpec = masterAth.gearBandSpec || "";
          const nextAmmoSize = masterAth.gearAmmoSize || "";
          const nextStance = masterAth.gearStance || "";

          if (
            (activeAth.name || "") !== nextName ||
            (activeAth.team || "") !== nextTeam ||
            (activeAth.gender || "") !== nextGender ||
            (activeAth.avatarUrl || "") !== nextAvatarUrl ||
            (activeAth.idCard || "") !== nextIdCard ||
            (activeAth.dob || "") !== nextDob ||
            (activeAth.hometown || "") !== nextHometown ||
            (activeAth.province || "") !== nextProvince ||
            (activeAth.country || "") !== nextCountry ||
            (activeAth.countryCode || "") !== nextCountryCode ||
            (activeAth.status || "") !== nextStatus ||
            (activeAth.gearSlingName || "") !== nextSlingName ||
            (activeAth.gearForkWidth || "") !== nextForkWidth ||
            (activeAth.gearBandSpec || "") !== nextBandSpec ||
            (activeAth.gearAmmoSize || "") !== nextAmmoSize ||
            (activeAth.gearStance || "") !== nextStance
          ) {
            changed = true;
            return {
              ...activeAth,
              name: nextName,
              team: nextTeam,
              gender: nextGender,
              avatarUrl: nextAvatarUrl,
              idCard: nextIdCard,
              dob: nextDob,
              hometown: nextHometown,
              province: nextProvince,
              country: nextCountry,
              countryCode: nextCountryCode,
              status: nextStatus,
              gearSlingName: nextSlingName,
              gearForkWidth: nextForkWidth,
              gearBandSpec: nextBandSpec,
              gearAmmoSize: nextAmmoSize,
              gearStance: nextStance,
            };
          }
        }
        return activeAth;
      });
      return changed ? updated : prevActive;
    });

    setTeamAthletes((prevTeam) => {
      let changed = false;
      const updated = prevTeam.map((activeAth) => {
        const masterAth = masterAthletes.find((m) => m.id === activeAth.id);
        if (masterAth) {
          const nextName = masterAth.name || "";
          const nextTeam = masterAth.team || "";
          const nextGender = masterAth.gender || "";
          const nextAvatarUrl = masterAth.avatarUrl || "";
          const nextIdCard = masterAth.idCard || "";
          const nextDob = masterAth.dob || "";
          const nextHometown = masterAth.hometown || "";
          const nextProvince = masterAth.province || "";
          const nextCountry = masterAth.country || "";
          const nextCountryCode = masterAth.countryCode || "";
          const nextStatus = masterAth.status || "";
          const nextSlingName = masterAth.gearSlingName || "";
          const nextForkWidth = masterAth.gearForkWidth || "";
          const nextBandSpec = masterAth.gearBandSpec || "";
          const nextAmmoSize = masterAth.gearAmmoSize || "";
          const nextStance = masterAth.gearStance || "";

          if (
            (activeAth.name || "") !== nextName ||
            (activeAth.team || "") !== nextTeam ||
            (activeAth.gender || "") !== nextGender ||
            (activeAth.avatarUrl || "") !== nextAvatarUrl ||
            (activeAth.idCard || "") !== nextIdCard ||
            (activeAth.dob || "") !== nextDob ||
            (activeAth.hometown || "") !== nextHometown ||
            (activeAth.province || "") !== nextProvince ||
            (activeAth.country || "") !== nextCountry ||
            (activeAth.countryCode || "") !== nextCountryCode ||
            (activeAth.status || "") !== nextStatus ||
            (activeAth.gearSlingName || "") !== nextSlingName ||
            (activeAth.gearForkWidth || "") !== nextForkWidth ||
            (activeAth.gearBandSpec || "") !== nextBandSpec ||
            (activeAth.gearAmmoSize || "") !== nextAmmoSize ||
            (activeAth.gearStance || "") !== nextStance
          ) {
            changed = true;
            return {
              ...activeAth,
              name: nextName,
              team: nextTeam,
              gender: nextGender,
              avatarUrl: nextAvatarUrl,
              idCard: nextIdCard,
              dob: nextDob,
              hometown: nextHometown,
              province: nextProvince,
              country: nextCountry,
              countryCode: nextCountryCode,
              status: nextStatus,
              gearSlingName: nextSlingName,
              gearForkWidth: nextForkWidth,
              gearBandSpec: nextBandSpec,
              gearAmmoSize: nextAmmoSize,
              gearStance: nextStance,
            };
          }
        }
        return activeAth;
      });
      return changed ? updated : prevTeam;
    });
  }, [masterAthletes]);


}
