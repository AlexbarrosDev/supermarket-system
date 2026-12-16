package com.alexdev.mappers;

import com.alexdev.domain.address.Address;
import com.alexdev.dtos.request.address.AddressCreateDTO;
import com.alexdev.dtos.request.address.AddressUpdateDTO;
import com.alexdev.dtos.response.address.AddressDetailsDTO;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;
import org.mapstruct.Mappings;

import java.util.List;

@Mapper(componentModel = "spring")
public interface AddressMapper {

    Address addressCreateDTOToAddressEntity(AddressCreateDTO addressCreateDTO);

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "street", ignore = true)
    @Mapping(target = "number", ignore = true)
    @Mapping(target = "city", ignore = true)
    @Mapping(target = "state", ignore = true)
    @Mapping(target = "zip", ignore = true)
    void updateAddressFromAddressDTO(
            AddressUpdateDTO addressUpdateDTO,
            @MappingTarget Address address
    );

    AddressDetailsDTO addressEntityToAddressDetailsDTO(Address address);

    List<AddressDetailsDTO> addressEntityListToAddressDetailsDTOList(List<Address> addresses);
}
